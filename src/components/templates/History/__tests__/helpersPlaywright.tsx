import {useRef, useState} from 'react';

import {composeStories} from '@storybook/react';

import {usePinnedChatsStore} from '../../../../hooks';
import {createPinnedChatsStore} from '../../../../utils';
import {History} from '../History';
import {HistoryList} from '../HistoryList';
import * as DefaultHistoryStories from '../__stories__/History.stories';

export const HistoryStories = composeStories(DefaultHistoryStories);

export function PendingPinnedHistory({quickAccess = false}: {quickAccess?: boolean}) {
    const pending = useRef<{resolve: () => void; reject: () => void}>();
    const [saveCount, setSaveCount] = useState(0);
    const [requestCount, setRequestCount] = useState(0);
    const [store] = useState(() =>
        createPinnedChatsStore({
            load: () => [],
            save: () =>
                new Promise<void>((resolve, reject) => {
                    setSaveCount((count) => count + 1);
                    pending.current = {resolve, reject: () => reject(new Error('Save failed'))};
                }),
        }),
    );
    const {pinnedChatIds, setPinned, isLoading, error} = usePinnedChatsStore(store);
    return (
        <>
            <button onClick={() => pending.current?.resolve()}>Resolve save</button>
            <button onClick={() => pending.current?.reject()}>Reject save</button>
            <output data-qa="save-count">{saveCount}</output>
            <output data-qa="pin-request-count">{requestCount}</output>
            {Boolean(error) && <div role="alert">Save failed</div>}
            <HistoryList
                chats={[
                    {id: 'first', name: 'First chat', createTime: '2025-11-12'},
                    {id: 'second', name: 'Second chat', createTime: '2025-11-11'},
                ]}
                pinnedChatIds={pinnedChatIds}
                onPinnedChange={(id, pinned) => {
                    setRequestCount((count) => count + 1);
                    setPinned(id, pinned);
                }}
                pinningDisabled={isLoading}
                quickAccess={quickAccess}
            />
        </>
    );
}

export function LongQuickAccessHistory({searchable = true}: {searchable?: boolean}) {
    const [pinnedChatIds, setPinnedChatIds] = useState<readonly string[]>(['29']);
    return (
        <div style={{display: 'flex', height: 240, width: 800}}>
            <History
                inline
                anchorElement={null}
                searchable={searchable}
                groupBy="none"
                chats={Array.from({length: 30}, (_, index) => ({
                    id: String(index),
                    name: 'Chat item ' + index,
                    createTime: null,
                }))}
                pinnedChatIds={pinnedChatIds}
                onPinnedChange={() => setPinnedChatIds([])}
                onDeleteChat={async () => {}}
            />
        </div>
    );
}

export function RetrySearch() {
    const failed = useRef(false);
    return (
        <div style={{width: 216, height: 360}}>
            <HistoryList
                inline
                chats={[]}
                messageSearch={{
                    debounceMs: 0,
                    search: async () => {
                        if (!failed.current) {
                            failed.current = true;
                            throw new Error('Offline');
                        }
                        return {
                            items: [
                                {
                                    chat: {id: '1', name: 'Planning', createTime: null},
                                    messageId: '1',
                                    text: 'Migration checklist',
                                },
                            ],
                        };
                    },
                }}
            />
        </div>
    );
}
