import {useState} from 'react';

import {composeStories} from '@storybook/react';

import * as DefaultAIStudioChatStories from '../__stories__/AIStudioChat.stories';

export const AIStudioChatStories = composeStories(DefaultAIStudioChatStories);

// Playwright CT callbacks passed from Node do not return their values to React.
export function DelayedFirstSend() {
    const [instance, setInstance] = useState(0);
    const [cancel, setCancel] = useState<() => void>();
    return (
        <>
            <button disabled={!cancel} onClick={() => setInstance(instance + 1)}>
                Reopen chat
            </button>
            <button disabled={!instance} onClick={cancel}>
                Reject send
            </button>
            <AIStudioChatStories.WithHistory
                key={instance}
                initialMessages={[]}
                preserveDrafts
                draftStorage={{scope: 'delayed', storage: 'localStorage'}}
                onBeforeSend={() =>
                    new Promise<false>((resolve) => {
                        setCancel(() => () => resolve(false));
                    })
                }
            />
        </>
    );
}
