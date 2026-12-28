import {type ReactNode, createElement} from 'react';

import {act, renderHook, waitFor} from '@testing-library/react';

import type {ChatDraftStorage} from '../draftStorage';
import {NewChatDraftIdContext, usePromptDrafts} from '../promptDrafts';

function deferred<T>() {
    let resolve: (value: T) => void = () => {};
    const promise = new Promise<T>((done) => {
        resolve = done;
    });
    return {promise, resolve};
}

describe('persistent prompt drafts', () => {
    afterEach(() => {
        window.localStorage.clear();
        jest.restoreAllMocks();
    });

    it('isolates workspaces and deletes only the selected entry', async () => {
        const {result, rerender} = renderHook(
            (scope: string) =>
                usePromptDrafts(true, 'chat', undefined, {scope, storage: 'localStorage'}),
            {initialProps: 'first'},
        );
        result.current.draft?.write('private');
        rerender('second');
        expect(result.current.draft?.getSnapshot().text).toBe('');
        result.current.draft?.write('other');
        rerender('first');
        await waitFor(() => expect(result.current.draft?.getSnapshot().text).toBe('private'));
        result.current.removeDraft?.('chat');
        rerender('second');
        await waitFor(() => expect(result.current.draft?.getSnapshot().text).toBe('other'));
        rerender('first');
        expect(window.localStorage.length).toBe(1);
        expect(result.current.draft?.getSnapshot().text).toBe('');
    });

    it('clears only the saved revision that was successfully sent', () => {
        const storage = {read: () => null, write: jest.fn()};
        const {result} = renderHook(() =>
            usePromptDrafts(true, 'A', undefined, {scope: 'user', storage}),
        );
        const draft = result.current.draft;
        if (!draft) {
            throw new Error('Expected drafts to be enabled');
        }
        draft.write('first');
        const pending = draft.write('', 'sending');
        expect(storage.write).toHaveBeenCalledTimes(1);
        draft.write('second');
        pending.finishSend?.(true);
        expect(storage.write).toHaveBeenLastCalledWith({scope: 'user', chatId: 'A'}, 'second');
        draft.write('', 'sending').finishSend?.(true);
        expect(storage.write).toHaveBeenLastCalledWith({scope: 'user', chatId: 'A'}, null);
    });

    it.each([true, false])(
        'waits across remounts for a pending send (success: %s)',
        async (success) => {
            let saved: string | null = 'original';
            const storage: ChatDraftStorage = {
                read: () => saved,
                write(_key, text) {
                    saved = text;
                },
            };
            const open = () =>
                renderHook(() => usePromptDrafts(true, 'A', undefined, {scope: 'user', storage}));
            const first = open();
            await waitFor(() =>
                expect(first.result.current.draft?.getSnapshot().text).toBe('original'),
            );
            const pending = first.result.current.draft?.write('', 'sending');
            first.unmount();
            const second = open();
            expect(saved).toBe('original');
            await act(async () => pending?.finishSend?.(success));
            expect(second.result.current.draft?.getSnapshot().text).toBe(success ? '' : 'original');
            expect(saved).toBe(success ? null : 'original');
        },
    );

    it('does not clear a newer New chat draft after an earlier send succeeds', async () => {
        const open = () =>
            renderHook(
                () =>
                    usePromptDrafts(true, undefined, undefined, {
                        scope: 'user',
                        storage: 'localStorage',
                    }),
                {
                    wrapper: ({children}: {children: ReactNode}) =>
                        createElement(
                            NewChatDraftIdContext.Provider,
                            {value: 'reserved'},
                            children,
                        ),
                },
            );
        const first = open();
        first.result.current.draft?.write('original');
        const pending = first.result.current.draft?.write('', 'sending');
        first.unmount();
        const second = open();
        second.result.current.draft?.write('newer');
        await act(async () => pending?.finishSend?.(true));
        second.unmount();
        const reopened = open();
        await waitFor(() =>
            expect(reopened.result.current.draft?.getSnapshot().text).toBe('newer'),
        );
    });

    it.each([true, false])(
        'keeps New chat until the assigned draft is saved (success: %s)',
        async (success) => {
            const transfer = deferred<boolean>();
            let reserved: string | undefined = 'assigned';
            let saved: string | null = 'original';
            const storage: ChatDraftStorage = {
                read: () => saved,
                async write({chatId}, text) {
                    if (chatId === undefined) {
                        saved = text;
                    } else if (!(await transfer.promise)) {
                        throw new Error('offline');
                    }
                },
            };
            const {result, rerender} = renderHook(
                (id: string | undefined) =>
                    usePromptDrafts(true, id, undefined, {scope: 'user', storage}),
                {
                    initialProps: undefined as string | undefined,
                    wrapper: ({children}: {children: ReactNode}) =>
                        createElement(NewChatDraftIdContext.Provider, {value: reserved}, children),
                },
            );
            await waitFor(() => expect(result.current.draft?.getSnapshot().text).toBe('original'));
            const pending = result.current.draft?.write('', 'sending');
            reserved = undefined;
            rerender('assigned');
            result.current.draft?.write('original', 'failed');
            pending?.finishSend?.(false);
            expect(saved).toBe('original');
            await act(async () => transfer.resolve(success));
            expect(saved).toBe(success ? null : 'original');
        },
    );

    it('does not access storage without opt-in or a scope', () => {
        const storage = {read: jest.fn(), write: jest.fn()};
        const {result, rerender} = renderHook(
            (enabled: boolean) =>
                usePromptDrafts(enabled, 'chat', '', {scope: enabled ? '' : 'first', storage}),
            {initialProps: false},
        );
        expect(result.current.draft).toBeUndefined();
        rerender(true);
        result.current.draft?.write('memory');
        expect(storage.read).not.toHaveBeenCalled();
        expect(storage.write).not.toHaveBeenCalled();
    });

    it('ignores a delayed server read after an edit or deletion', async () => {
        const load = deferred<string>();
        const storage = {read: () => load.promise, write: jest.fn()};
        const {result, rerender} = renderHook(
            (id: string) => usePromptDrafts(true, id, undefined, {scope: 'account', storage}),
            {initialProps: 'A'},
        );
        result.current.draft?.write('newer');
        rerender('B');
        result.current.removeDraft?.('B');
        await act(async () => load.resolve('stale'));
        expect(result.current.draft?.getSnapshot().text).toBe('');
        rerender('A');
        expect(result.current.draft?.getSnapshot().text).toBe('newer');
        expect(storage.write).toHaveBeenLastCalledWith({scope: 'account', chatId: 'B'}, null);
    });

    it('does not replace new input with a late backend response', async () => {
        const load = deferred<string>();
        const storage = {read: () => load.promise, write: jest.fn()};
        const {result} = renderHook(() =>
            usePromptDrafts(true, 'A', 'seed', {scope: 'account', storage}),
        );
        result.current.draft?.write('new input');
        await act(async () => load.resolve('previous session'));
        expect(result.current.draft?.getSnapshot().text).toBe('new input');
    });

    it('orders writes for New chat across remounts and skips superseded edits', async () => {
        const first = deferred<void>();
        const writes: (string | null)[] = [];
        const storage: ChatDraftStorage = {
            read: async () => writes.at(-1) ?? null,
            async write(_key, text) {
                writes.push(text);
                if (writes.length === 1) {
                    await first.promise;
                }
            },
        };
        const mount = () =>
            renderHook(() =>
                usePromptDrafts(true, undefined, undefined, {scope: 'account', storage}),
            );
        const editor = mount();
        editor.result.current.draft?.write('a');
        editor.result.current.draft?.write('ab');
        editor.result.current.draft?.write('abc');
        editor.unmount();
        const reopened = mount();
        expect(writes).toEqual(['a']);
        first.resolve();
        await waitFor(() => expect(reopened.result.current.draft?.getSnapshot().text).toBe('abc'));
        expect(writes).toEqual(['a', 'abc']);
    });

    it('keeps unsent text in memory if the browser blocks storage', () => {
        jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
            throw new Error('blocked');
        });
        jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
            throw new Error('quota');
        });
        const {result, rerender} = renderHook(
            (id: string) =>
                usePromptDrafts(true, id, undefined, {scope: 'account', storage: 'localStorage'}),
            {initialProps: 'A'},
        );
        result.current.draft?.write('unsent');
        rerender('B');
        rerender('A');
        expect(result.current.draft?.getSnapshot().text).toBe('unsent');
    });
});
