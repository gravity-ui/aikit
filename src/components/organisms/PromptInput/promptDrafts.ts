import {createContext, useContext, useMemo, useState} from 'react';

type DraftId = string | undefined;
type Draft = {text: string; failed?: boolean};
const emptyDraft: Draft = {text: ''};

// AIStudioChat reserves the ID before its first send so assigning it preserves the composer.
export const NewChatDraftIdContext = createContext<DraftId>(undefined);

function createDrafts(initialId: DraftId, initialValue = '') {
    // undefined is the unsaved conversation and cannot collide with a real chat ID.
    const entries = new Map<DraftId, Draft>();
    if (initialValue) {
        entries.set(initialId, {text: initialValue});
    }
    const listeners = new Set<() => void>();

    function write(id: DraftId, text: string, failed: boolean) {
        const entry = {text, failed};
        entries.set(id, entry);
        listeners.forEach((notify) => notify());
        return entry;
    }

    return {
        subscribe(notify: () => void) {
            listeners.add(notify);
            return () => {
                listeners.delete(notify);
            };
        },
        remove(id: string) {
            entries.delete(id);
            listeners.forEach((notify) => notify());
        },
        forChat(id: DraftId) {
            return {
                id,
                getSnapshot: () => entries.get(id) ?? emptyDraft,
                write: (text: string, failed = false) => write(id, text, failed),
                // A newer edit, another send or deletion supersedes this request.
                isCurrent: (entry: Draft) => entries.get(id) === entry,
            };
        },
    };
}

export function usePromptDrafts(enabled: boolean, activeId: DraftId, initialValue?: string) {
    const newChatId = useContext(NewChatDraftIdContext);
    const chatId = activeId ?? newChatId;
    // Seed only the initial chat. Changing the active chat selects an existing slot.
    const [drafts, setDrafts] = useState(() =>
        enabled ? createDrafts(chatId, initialValue) : undefined,
    );
    if (enabled !== Boolean(drafts)) {
        setDrafts(enabled ? createDrafts(chatId, initialValue) : undefined);
    }
    const draft = useMemo(() => {
        if (!drafts) {
            return undefined;
        }
        return {...drafts.forChat(chatId), subscribe: drafts.subscribe};
    }, [chatId, drafts]);
    return {draft, removeDraft: drafts?.remove};
}

export const PromptDraftContext =
    createContext<ReturnType<typeof usePromptDrafts>['draft']>(undefined);
