import {createContext, useContext, useLayoutEffect, useMemo, useState} from 'react';

import {type ChatDraftStorageConfig, createDraftStorage} from './draftStorage';

type DraftId = string | undefined;
type Draft = {
    text: string;
    failed?: boolean;
    saved?: Promise<boolean>;
    finishSend?: (success: boolean) => void;
};
const emptyDraft: Draft = {text: ''};

// AIStudioChat reserves the ID before its first send so assigning it preserves the composer.
export const NewChatDraftIdContext = createContext<DraftId>(undefined);

function createDrafts(initialId: DraftId, initialValue = '', config?: ChatDraftStorageConfig) {
    const persistence = config && createDraftStorage(config);
    let reservedId: DraftId;
    let mounted = false;
    // undefined is the unsaved conversation and cannot collide with a real chat ID.
    const entries = new Map<DraftId, Draft>();
    if (initialValue) {
        entries.set(initialId, {text: initialValue});
    }
    const loaded = new Set<DraftId>();
    const listeners = new Set<() => void>();

    function write(id: DraftId, text: string, state?: 'failed' | 'sending') {
        const entry: Draft = {text, failed: state === 'failed'};
        loaded.add(id);
        entries.set(id, entry);
        const isReserved = id !== undefined && id === reservedId;
        const storageId = isReserved ? undefined : id;
        if (state === 'sending' && persistence) {
            const finish = persistence.beginSend(storageId);
            entry.finishSend = (success) => {
                // A failed first send may already belong to an assigned chat.
                // Keep New chat until its replacement has actually been saved.
                const replacement = entries.get(id)?.saved;
                if (!success && isReserved && id !== reservedId && replacement) {
                    replacement.then(finish);
                } else {
                    finish(success);
                }
            };
        } else if (mounted) {
            entry.saved = persistence?.write(storageId, text);
        }
        listeners.forEach((notify) => notify());
        return entry;
    }

    return {
        scope: config?.scope,
        storage: config?.storage,
        activate(id: DraftId, newChatId: DraftId) {
            mounted = true;
            reservedId = newChatId;
            let active = true;
            if (persistence && !loaded.has(id)) {
                persistence.read(id === reservedId ? undefined : id).then((text) => {
                    if (active && !loaded.has(id)) {
                        loaded.add(id);
                        if (typeof text === 'string') {
                            entries.set(id, {text});
                            listeners.forEach((notify) => notify());
                        }
                    }
                });
            }
            return () => {
                active = false;
                mounted = false;
            };
        },
        subscribe(notify: () => void) {
            listeners.add(notify);
            return () => {
                listeners.delete(notify);
            };
        },
        remove(id: string) {
            loaded.add(id);
            entries.delete(id);
            persistence?.write(id, '');
            listeners.forEach((notify) => notify());
        },
        forChat(id: DraftId) {
            return {
                id,
                getSnapshot: () => entries.get(id) ?? emptyDraft,
                write: (text: string, state?: 'failed' | 'sending') => write(id, text, state),
                // A newer edit, another send or deletion supersedes this request.
                isCurrent: (entry: Draft) => entries.get(id) === entry,
            };
        },
    };
}

export function usePromptDrafts(
    enabled: boolean,
    activeId: DraftId,
    initialValue?: string,
    storage?: ChatDraftStorageConfig,
) {
    const newChatId = useContext(NewChatDraftIdContext);
    const chatId = activeId ?? newChatId;
    const config = enabled && storage?.scope ? storage : undefined;
    // Seed only the initial chat. Changing the active chat selects an existing slot.
    const initialize = () => (enabled ? createDrafts(chatId, initialValue, config) : undefined);
    const [drafts, setDrafts] = useState(initialize);
    if (
        enabled !== Boolean(drafts) ||
        drafts?.scope !== config?.scope ||
        drafts?.storage !== config?.storage
    ) {
        setDrafts(initialize);
    }
    useLayoutEffect(() => drafts?.activate(chatId, newChatId), [chatId, drafts, newChatId]);
    const draft = useMemo(() => {
        if (!drafts) {
            return undefined;
        }
        return {scope: drafts.scope, ...drafts.forChat(chatId), subscribe: drafts.subscribe};
    }, [chatId, drafts]);
    return {draft, removeDraft: drafts?.remove};
}

export const PromptDraftContext =
    createContext<ReturnType<typeof usePromptDrafts>['draft']>(undefined);
