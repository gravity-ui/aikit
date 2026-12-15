import {act, renderHook} from '@testing-library/react';

import {useLocalStorageChatNames} from '../useLocalStorageChatNames';

const key = 'chat-names:test';

afterEach(() => {
    jest.restoreAllMocks();
    localStorage.removeItem(key);
});

it('replaces a record with an invalid shape on the next save', async () => {
    localStorage.setItem(key, '{"chat":"old title"}');
    const {result} = renderHook(() => useLocalStorageChatNames(key));
    expect(result.current.names?.size).toBe(0);

    await act(async () => result.current.onRename('chat', 'New title'));

    expect(result.current.names?.get('chat')).toBe('New title');
    expect(JSON.parse(localStorage.getItem(key) ?? 'null')).toEqual([['chat', 'New title']]);
});

it('propagates read access errors when saving', async () => {
    const {result} = renderHook(() => useLocalStorageChatNames(key));
    const error = new DOMException('Storage is unavailable', 'SecurityError');
    const write = jest.spyOn(Storage.prototype, 'setItem');
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
        throw error;
    });

    await expect(result.current.onRename('chat', 'New title')).rejects.toBe(error);
    expect(write).not.toHaveBeenCalled();
    expect(result.current.names?.size).toBe(0);
});

it('propagates quota errors and preserves the existing record', async () => {
    const existing = '[["chat","Old title"]]';
    localStorage.setItem(key, existing);
    const {result} = renderHook(() => useLocalStorageChatNames(key));
    const error = new DOMException('Storage is full', 'QuotaExceededError');
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw error;
    });

    await expect(result.current.onRename('chat', 'New title')).rejects.toBe(error);
    expect(result.current.names?.get('chat')).toBe('Old title');
    expect(localStorage.getItem(key)).toBe(existing);
});
