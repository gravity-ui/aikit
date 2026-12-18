import {useState} from 'react';

import {composeStories} from '@storybook/react';

import {MessageList} from '..';
import {BaseMessageActionType, type TAssistantMessage} from '../../../../types/messages';
import * as DefaultMessageListStories from '../__stories__/MessageList.stories';

export const MessageListStories = composeStories(DefaultMessageListStories);

export function PersistentAlertToggle({
    virtualized,
    external,
}: {
    virtualized?: boolean;
    external?: boolean;
}) {
    const [showAlert, setShowAlert] = useState(true);

    return (
        <div>
            <button type="button" onClick={() => setShowAlert(!showAlert)}>
                {showAlert ? 'Hide alert' : 'Show alert'}
            </button>
            <MessageListStories.WithPersistentAlert
                {...(showAlert ? {} : {persistentAlert: null})}
                autoScroll={false}
                scrollMode={external ? 'external' : 'internal'}
                virtualized={virtualized}
            />
        </div>
    );
}

export function VirtualizedPopupReplacement({messageId}: {messageId: string}) {
    return (
        <div style={{height: 400, width: 480, display: 'flex'}}>
            <MessageList
                virtualized
                messages={[
                    {id: messageId, role: 'assistant', content: 'First reply'},
                    {id: 'second', role: 'assistant', content: 'Second reply'},
                ]}
                assistantActions={[
                    {
                        type: BaseMessageActionType.Dislike,
                        onClick: () => {},
                        popup: {getContent: () => 'Feedback for the original message'},
                    },
                ]}
            />
        </div>
    );
}

const history: TAssistantMessage[] = Array.from({length: 24}, (_, index) => ({
    id: String(index),
    role: 'assistant',
    content: 'Message ' + index,
}));

export function HistoryDuringStreaming() {
    const [expanded, setExpanded] = useState(false);
    const reply = expanded
        ? 'Streaming reply\n\nA new paragraph.\n\nAnother new paragraph.'
        : 'Streaming reply';

    return (
        <div>
            <button type="button" onClick={() => setExpanded(true)}>
                Load history and extend reply
            </button>
            <div style={{display: 'flex', flexDirection: 'column', height: 300, width: 650}}>
                <MessageList
                    autoScroll={false}
                    status="streaming"
                    messages={[
                        ...history.slice(expanded ? 0 : 4),
                        {id: 'reply', role: 'assistant', content: reply},
                    ]}
                />
            </div>
        </div>
    );
}
