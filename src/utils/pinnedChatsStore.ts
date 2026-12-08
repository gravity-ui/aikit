/** Persistence belongs to the application; only chat identifiers are stored. */
export interface PinnedChatsStorage {
    load: () => readonly string[] | Promise<readonly string[]>;
    save: (ids: readonly string[]) => void | Promise<void>;
}

export interface PinnedChatsSnapshot {
    readonly pinnedChatIds: readonly string[];
    readonly isLoading: boolean;
    readonly error: unknown;
}

export interface PinnedChatsStore {
    getSnapshot: () => PinnedChatsSnapshot;
    subscribe: (listener: () => void) => () => void;
    load: () => Promise<void>;
    setPinned: (id: string, pinned: boolean) => Promise<void>;
}

function validateIds(value: unknown): readonly string[] {
    if (!Array.isArray(value) || value.some((id) => typeof id !== 'string')) {
        throw new Error('Pinned chats must be an array of string identifiers');
    }
    return Object.freeze([...new Set<string>(value)]);
}

interface LocalPinnedChatsStorage {
    updatePin: (id: string, pinned: boolean) => readonly string[] | Promise<readonly string[]>;
    subscribe: (listener: () => void) => () => void;
}

function updateIds(ids: readonly string[], id: string, pinned: boolean): readonly string[] {
    if (ids.includes(id) === pinned) {
        return ids;
    }
    return Object.freeze(pinned ? [...ids, id] : ids.filter((item) => item !== id));
}

/**
 * Creates a store with application-provided persistence. Operations are serialized and only
 * successful saves update the snapshot. Errors are exposed in the snapshot; operations resolve.
 * Create a separate store for each account and keep its identity stable across renders.
 */
export function createPinnedChatsStore(storage: PinnedChatsStorage): PinnedChatsStore {
    return createStore(storage);
}

function createStore(
    storage: PinnedChatsStorage,
    localStorage?: LocalPinnedChatsStorage,
): PinnedChatsStore {
    let snapshot: PinnedChatsSnapshot = {
        pinnedChatIds: Object.freeze([]),
        isLoading: false,
        error: undefined,
    };
    let loaded = false;
    let pending = 0;
    let queue = Promise.resolve();
    let unsubscribeFromStorage: (() => void) | undefined;
    const listeners = new Set<() => void>();
    const update = (patch: Partial<PinnedChatsSnapshot>) => {
        snapshot = {...snapshot, ...patch};
        listeners.forEach((listener) => listener());
    };
    const load = async () => {
        const pinnedChatIds = validateIds(await storage.load());
        loaded = true;
        update({pinnedChatIds});
    };
    const ensureLoaded = async () => {
        if (!loaded) {
            await load();
        }
    };
    const enqueue = (operation: () => Promise<void>) => {
        pending += 1;
        update({isLoading: true});
        queue = queue.then(async () => {
            try {
                await operation();
                update({error: undefined});
            } catch (error) {
                update({error});
            } finally {
                pending -= 1;
                update({isLoading: pending > 0});
            }
        });
        return queue;
    };
    return {
        getSnapshot: () => snapshot,
        subscribe: (listener) => {
            listeners.add(listener);
            if (!unsubscribeFromStorage && localStorage) {
                unsubscribeFromStorage = localStorage.subscribe(() => enqueue(load));
            }
            return () => {
                listeners.delete(listener);
                if (listeners.size === 0) {
                    unsubscribeFromStorage?.();
                    unsubscribeFromStorage = undefined;
                }
            };
        },
        load: () => enqueue(localStorage ? load : ensureLoaded),
        setPinned: (id, pinned) =>
            enqueue(async () => {
                if (localStorage) {
                    const pinnedChatIds = await localStorage.updatePin(id, pinned);
                    loaded = true;
                    update({pinnedChatIds});
                    return;
                }
                await ensureLoaded();
                const current = snapshot.pinnedChatIds;
                const next = updateIds(current, id, pinned);
                if (next === current) {
                    return;
                }
                await storage.save([...next]);
                update({pinnedChatIds: next});
            }),
    };
}

/** Browser storage is accessed lazily, so creation is safe during server rendering. */
export function createLocalStoragePinnedChatsStore(key: string): PinnedChatsStore {
    const load = () => {
        const value = window.localStorage.getItem(key);
        return validateIds(value === null ? [] : JSON.parse(value));
    };
    const storage = {
        load,
        save: (ids) => window.localStorage.setItem(key, JSON.stringify(ids)),
    } satisfies PinnedChatsStorage;
    return createStore(storage, {
        updatePin: (id, pinned) => {
            const apply = () => {
                const current = load();
                const next = updateIds(current, id, pinned);
                if (next !== current) {
                    storage.save(next);
                }
                return next;
            };
            // Hold the lock across the read and write so simultaneous tabs cannot lose pins.
            return window.navigator.locks
                ? window.navigator.locks.request(`aikit:pinned-chats:${key}`, apply)
                : apply();
        },
        subscribe: (listener) => {
            const onStorage = (event: StorageEvent) => {
                if (
                    event.storageArea === window.localStorage &&
                    (event.key === key || event.key === null)
                ) {
                    listener();
                }
            };
            window.addEventListener('storage', onStorage);
            return () => window.removeEventListener('storage', onStorage);
        },
    });
}
