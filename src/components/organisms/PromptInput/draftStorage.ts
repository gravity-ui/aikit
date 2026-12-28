export interface ChatDraftKey {
    scope: string;
    /** Undefined for New chat, even when the host reserves a temporary ID. */
    chatId?: string;
}

export interface ChatDraftStorage {
    read(key: ChatDraftKey): string | null | Promise<string | null>;
    /** A null value removes the draft. */
    write(key: ChatDraftKey, text: string | null): void | Promise<void>;
}

export interface ChatDraftStorageConfig {
    /** Stable identifier unique to the account and workspace. */
    scope: string;
    storage: 'localStorage' | ChatDraftStorage;
}

function storageKey({scope, chatId}: ChatDraftKey) {
    return 'g-aikit:draft:' + JSON.stringify([scope, chatId]);
}

const local: ChatDraftStorage = {
    read: (key) => window.localStorage.getItem(storageKey(key)),
    write(key, text) {
        if (text === null) {
            window.localStorage.removeItem(storageKey(key));
        } else {
            window.localStorage.setItem(storageKey(key), text);
        }
    },
};

// Share pending operations across remounts without keeping application adapters alive.
type WriteQueue = Map<string, {done: Promise<boolean>}>;
const queues = new WeakMap<ChatDraftStorage, WriteQueue>();
const sends = new WeakMap<ChatDraftStorage, Map<string, Promise<void>>>();

export function createDraftStorage({scope, storage}: ChatDraftStorageConfig) {
    const adapter = storage === 'localStorage' ? local : storage;

    return {
        // Keep a pending send independent of the lifetime of the mounted composer.
        beginSend(chatId?: string) {
            const id = storageKey({scope, chatId});
            const active = sends.get(adapter) ?? new Map<string, Promise<void>>();
            let release!: () => void;
            const pending = new Promise<void>((resolve) => {
                release = resolve;
            });
            active.set(id, pending);
            sends.set(adapter, active);
            return (success: boolean) => {
                if (active.get(id) === pending) {
                    active.delete(id);
                    if (success) {
                        this.write(chatId, '');
                    }
                }
                release();
            };
        },
        async read(chatId?: string) {
            const key = {scope, chatId};
            try {
                const id = storageKey(key);
                const sending = sends.get(adapter)?.get(id);
                if (sending) {
                    await sending;
                }
                const pending = queues.get(adapter)?.get(id);
                if (pending) {
                    await pending.done;
                }
                return await adapter.read(key);
            } catch {
                return null;
            }
        },
        async write(chatId: string | undefined, text: string): Promise<boolean> {
            const key = {scope, chatId};
            const id = storageKey(key);
            sends.get(adapter)?.delete(id);
            const queue: WriteQueue = queues.get(adapter) ?? new Map();
            const previous = queue.get(id);
            const save = () => adapter.write(key, text || null);
            try {
                // Skip superseded edits while a server write is in flight.
                const pending = {done: Promise.resolve(false)};
                const result = previous
                    ? previous.done.then<void | false>(() =>
                          queue.get(id) === pending ? save() : false,
                      )
                    : save();
                if (!result) {
                    return true;
                }
                pending.done = result
                    .then(
                        (saved) => saved !== false,
                        () => false,
                    )
                    .finally(() => {
                        if (queue.get(id) === pending) {
                            queue.delete(id);
                        }
                    });
                queue.set(id, pending);
                queues.set(adapter, queue);
                return pending.done;
            } catch {
                // Storage may be blocked or full. Keep editing in memory.
                return false;
            }
        },
    };
}
