import {act, renderHook} from '@testing-library/react';

import {
    type HistorySearchPage,
    type HistorySearchRequest,
    useMessageSearch,
} from './useMessageSearch';

const chat = {id: 'one', name: 'Planning', createTime: null};
const first = {chat, messageId: '1', text: 'first'};
const second = {chat, messageId: '2', text: 'second'};

async function tick(ms = 250) {
    await act(async () => {
        jest.advanceTimersByTime(ms);
    });
}

describe('History message search', () => {
    beforeEach(() => {
        jest.useFakeTimers();
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it('debounces, aborts stale requests and ignores responses even if the server ignores cancellation', async () => {
        let resolve!: (page: HistorySearchPage) => void;
        const pending = new Promise<HistorySearchPage>((done) => {
            resolve = done;
        });
        const search = jest.fn(({query}: HistorySearchRequest) =>
            query === 'first' ? pending : Promise.resolve({items: [second]}),
        );
        const {result, rerender, unmount} = renderHook(
            (query: string) => useMessageSearch({search}, query),
            {initialProps: 'f'},
        );
        await tick(200);
        rerender(' first ');
        await tick(249);
        expect(search).not.toHaveBeenCalled();
        await tick(1);
        expect(search.mock.calls[0][0].query).toBe('first');
        rerender('second');
        expect(search.mock.calls[0][0].signal.aborted).toBe(true);
        await tick();
        await act(async () => resolve({items: [first]}));
        expect(result.current?.items).toEqual([second]);
        unmount();
        expect(search.mock.calls[1][0].signal.aborted).toBe(true);
    });

    it('ignores the original response after returning to the same query', async () => {
        let resolve!: (page: HistorySearchPage) => void;
        const pending = new Promise<HistorySearchPage>((done) => {
            resolve = done;
        });
        const search = jest
            .fn()
            .mockReturnValueOnce(pending)
            .mockResolvedValueOnce({items: []})
            .mockResolvedValueOnce({items: [second]});
        const {result, rerender} = renderHook(
            (query: string) => useMessageSearch({search}, query),
            {initialProps: 'A'},
        );
        await tick();
        rerender('B');
        await tick();
        rerender('A');
        await tick();
        expect(result.current?.items).toEqual([second]);
        await act(async () => resolve({items: [first]}));
        expect(result.current?.items).toEqual([second]);
    });

    it('keeps the first page on failure, retries the same cursor and deduplicates results', async () => {
        const search = jest
            .fn()
            .mockResolvedValueOnce({items: [first], nextCursor: 'next'})
            .mockRejectedValueOnce(new Error('offline'))
            .mockResolvedValueOnce({items: [first, second]});
        const {result} = renderHook(() => useMessageSearch({search}, 'query'));
        await tick();
        act(() => result.current?.load());
        await tick(0);
        expect(result.current?.error).toBe(true);
        expect(result.current?.items).toEqual([first]);
        act(() => result.current?.load());
        await tick(0);
        expect(search.mock.calls.map(([request]) => request.cursor)).toEqual([
            undefined,
            'next',
            'next',
        ]);
        expect(result.current?.items).toEqual([first, second]);
        expect(result.current?.more).toBe(false);
    });

    it('discards the previous workspace results and cancels pending work on clear', async () => {
        const search = jest.fn().mockResolvedValue({items: [first]});
        const {result, rerender} = renderHook(
            ({scope, query}) => useMessageSearch({search, scope}, query),
            {initialProps: {scope: 'A', query: 'hello'}},
        );
        await tick();
        expect(result.current?.items).toEqual([first]);
        rerender({scope: 'B', query: 'hello'});
        expect(result.current?.items).toEqual([]);
        rerender({scope: 'B', query: ' '});
        await tick();
        expect(search).toHaveBeenCalledTimes(1);
        expect(result.current).toBeUndefined();
    });
});
