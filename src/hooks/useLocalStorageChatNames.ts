import {useCallback, useEffect, useState} from 'react';

import type {ChatRenameConfig} from '../types';

const EMPTY_NAMES: ReadonlyMap<string, string> = new Map();

function readNames(key: string): Map<string, string> {
    const raw = window.localStorage.getItem(key);
    if (raw === null) {
        return new Map();
    }

    let entries: unknown;
    try {
        entries = JSON.parse(raw);
    } catch (error) {
        if (error instanceof SyntaxError) {
            return new Map();
        }
        throw error;
    }

    const names = new Map<string, string>();
    if (!Array.isArray(entries)) {
        return names;
    }

    for (const entry of entries) {
        if (
            Array.isArray(entry) &&
            entry.length === 2 &&
            typeof entry[0] === 'string' &&
            typeof entry[1] === 'string'
        ) {
            names.set(entry[0], entry[1]);
        }
    }
    return names;
}

/** Stores only custom titles. Use a distinct key for each account or workspace. */
export function useLocalStorageChatNames(storageKey: string): ChatRenameConfig {
    const [snapshot, setSnapshot] = useState<{key: string; names: ReadonlyMap<string, string>}>();
    useEffect(() => {
        const load = () => {
            try {
                setSnapshot({key: storageKey, names: readNames(storageKey)});
            } catch {
                setSnapshot({key: storageKey, names: EMPTY_NAMES});
            }
        };
        const onStorage = (event: StorageEvent) => {
            if (event.key === storageKey || event.key === null) {
                load();
            }
        };
        load();
        window.addEventListener('storage', onStorage);
        return () => window.removeEventListener('storage', onStorage);
    }, [storageKey]);

    const onRename = useCallback(
        async (chatId: string, name: string) => {
            const save = () => {
                const names = readNames(storageKey);
                names.set(chatId, name);
                window.localStorage.setItem(storageKey, JSON.stringify([...names]));
                return names;
            };
            const names = window.navigator.locks
                ? await window.navigator.locks.request(`aikit:chat-names:${storageKey}`, save)
                : save();
            setSnapshot((current) =>
                current?.key === storageKey ? {key: storageKey, names} : current,
            );
        },
        [storageKey],
    );
    return {
        scope: storageKey,
        names: snapshot?.key === storageKey ? snapshot.names : EMPTY_NAMES,
        onRename,
    };
}
