import {useState} from 'react';

import {Button, Switch} from '@gravity-ui/uikit';

import {ChatContainer} from '../..';
import {StoryPlayground} from '../../../../../demo/StoryPlayground/StoryPlayground';
import {useChatActivity} from '../../../../../hooks/useChatActivity';
import type {ChatType} from '../../../../../types';
import {createChatActivityStore} from '../../../../../utils/chatActivity';

import {type Story, mockChatMessages, mockChats} from './shared';

const initialChats = mockChats.slice(0, 3);
const unreadChat = initialChats[1];
const backgroundChat = initialChats[2];
const unreadResponse = {
    id: 'adaptive-history-unread',
    role: 'assistant',
    content: 'Try replacing the last line with an image from the opening stanza.',
} as const;
const backgroundResponse = {
    id: 'adaptive-history-completed',
    role: 'assistant',
    content: 'The application logs show a missing environment variable.',
} as const;

const answersByChat = {
    [unreadChat.id]: unreadResponse,
    [backgroundChat.id]: backgroundResponse,
};

export const AdaptiveEmptyHistory: Story = {
    args: {historyLayout: 'adaptive', isMobile: false, chats: []},
    render: (args) => (
        <div style={{width: 800, maxWidth: '100vw', height: 480}}>
            <ChatContainer {...args} />
        </div>
    ),
};

function createExampleActivity() {
    const activityStore = createChatActivityStore({accountId: 'storybook', storage: null});
    const unreadGeneration = activityStore.startGeneration(unreadChat.id);
    unreadGeneration.responseReceived(unreadResponse.id);
    unreadGeneration.finish();
    return {
        store: activityStore,
        backgroundGeneration: activityStore.startGeneration(backgroundChat.id),
    };
}

export const AdaptiveHistory: Story = {
    args: {historyLayout: 'adaptive', isMobile: false},
    render: (args) => {
        const [wide, setWide] = useState(true);
        const [chats, setChats] = useState(initialChats);
        const [activeChat, setActiveChat] = useState<ChatType | undefined>(initialChats[0]);
        const [pinnedChatIds, setPinnedChatIds] = useState<readonly string[]>([unreadChat.id]);
        const [{store, backgroundGeneration}] = useState(createExampleActivity);
        const {chats: activityByChat} = useChatActivity(store);
        const isGenerating = activityByChat[backgroundChat.id]?.isGenerating;
        const activeChatIsGenerating = activeChat && activityByChat[activeChat.id]?.isGenerating;
        const answer =
            activeChat && !activeChatIsGenerating ? answersByChat[activeChat.id] : undefined;

        const handleDeleteChat = async (chat: ChatType) => {
            setChats((previous) => previous.filter(({id}) => id !== chat.id));
            setPinnedChatIds((previous) => previous.filter((id) => id !== chat.id));
            setActiveChat((current) => (current?.id === chat.id ? undefined : current));
        };

        return (
            <StoryPlayground
                previewStyle={{width: wide ? '800px' : '600px', height: '640px'}}
                controls={
                    <>
                        <Switch checked={wide} onUpdate={setWide}>
                            Wide chat container
                        </Switch>
                        <Button
                            disabled={!isGenerating}
                            onClick={() => {
                                backgroundGeneration.responseReceived(backgroundResponse.id);
                                backgroundGeneration.finish();
                            }}
                        >
                            Finish background response
                        </Button>
                    </>
                }
            >
                <ChatContainer
                    {...args}
                    chats={chats}
                    activeChat={activeChat}
                    onSelectChat={setActiveChat}
                    onDeleteChat={args.onDeleteChat ?? handleDeleteChat}
                    onCreateChat={() => setActiveChat(undefined)}
                    messages={
                        answer ? [answer] : activeChat && mockChatMessages[activeChat.id]?.slice(-2)
                    }
                    status={activeChatIsGenerating ? 'submitted' : 'ready'}
                    chatActivity={{store, isPanelVisible: true, renderedResponseId: answer?.id}}
                    historyProps={{
                        ...args.historyProps,
                        pinnedChatIds,
                        onPinnedChange: (id, pinned) =>
                            setPinnedChatIds((previous) =>
                                pinned ? [...previous, id] : previous.filter((item) => item !== id),
                            ),
                    }}
                />
            </StoryPlayground>
        );
    },
};

export const ResizableHistory: Story = {
    args: {
        historyLayout: 'adaptive',
        isMobile: false,
        historySidebarResize: {storageKey: 'aikit-story-history-width'},
    },
    render: (args) => {
        const [activeChat, setActiveChat] = useState<ChatType | undefined>(initialChats[0]);
        return (
            <div style={{width: 1000, maxWidth: '100vw', height: 640}}>
                <ChatContainer
                    {...args}
                    chats={initialChats}
                    activeChat={activeChat}
                    onSelectChat={setActiveChat}
                    onCreateChat={() => setActiveChat(undefined)}
                    messages={activeChat && mockChatMessages[activeChat.id]}
                />
            </div>
        );
    },
};

export const HistoryActionRequired: Story = {
    args: {historyLayout: 'adaptive', isMobile: false},
    render: (args) => {
        const [{store}] = useState(createExampleActivity);
        const [activeChat, setActiveChat] = useState<ChatType>();
        const answer = activeChat?.id === unreadChat.id ? unreadResponse : undefined;
        const [first, setFirst] = useState(true);
        const [second, setSecond] = useState(true);
        const [paused, setPaused] = useState(false);
        const [unreadNeedsAction, setUnreadNeedsAction] = useState(false);
        const actionRequiredChatIds = [
            ...(first || second ? [initialChats[0].id] : []),
            ...(paused ? [backgroundChat.id] : []),
            ...(unreadNeedsAction ? [unreadChat.id] : []),
        ];

        return (
            <StoryPlayground
                previewStyle={{width: '800px', height: '560px'}}
                controls={
                    <>
                        <Switch checked={first} onUpdate={setFirst}>
                            First confirmation pending
                        </Switch>
                        <Switch checked={second} onUpdate={setSecond}>
                            Second confirmation pending
                        </Switch>
                        <Switch checked={unreadNeedsAction} onUpdate={setUnreadNeedsAction}>
                            Request approval in unread chat
                        </Switch>
                        <Switch checked={paused} onUpdate={setPaused}>
                            Pause generation for approval
                        </Switch>
                    </>
                }
            >
                <ChatContainer
                    {...args}
                    chats={initialChats}
                    activeChat={activeChat}
                    onSelectChat={setActiveChat}
                    onCreateChat={() => setActiveChat(undefined)}
                    messages={
                        answer
                            ? [...mockChatMessages[unreadChat.id], answer]
                            : activeChat && mockChatMessages[activeChat.id]
                    }
                    onSendMessage={async () => false}
                    chatActivity={{store, isPanelVisible: true, renderedResponseId: answer?.id}}
                    historyProps={{actionRequiredChatIds}}
                />
            </StoryPlayground>
        );
    },
};

export const ChatDrafts: Story = {
    args: {historyLayout: 'adaptive', isMobile: false, preserveDrafts: true},
    render: (args) => {
        const [activeChat, setActiveChat] = useState<ChatType>();
        const [chats, setChats] = useState(initialChats);
        const [messages, setMessages] = useState(mockChatMessages);
        return (
            <div style={{width: 800, maxWidth: '100vw', height: 560}}>
                <ChatContainer
                    {...args}
                    chats={chats}
                    activeChat={activeChat}
                    onSelectChat={setActiveChat}
                    onCreateChat={() => setActiveChat(undefined)}
                    messages={activeChat ? messages[activeChat.id] : []}
                    onSendMessage={async ({content}) => {
                        const chat = activeChat ?? {
                            id: 'draft-' + chats.length,
                            name: content,
                            createTime: new Date().toISOString(),
                        };
                        if (!activeChat) {
                            setChats([chat, ...chats]);
                            setActiveChat(chat);
                        }
                        setMessages((previous) => ({
                            ...previous,
                            [chat.id]: [...(previous[chat.id] ?? []), {role: 'user', content}],
                        }));
                    }}
                />
            </div>
        );
    },
};

export const PersistentChatDrafts: Story = {
    ...ChatDrafts,
    args: {
        ...ChatDrafts.args,
        draftStorage: {scope: 'storybook-chat-drafts', storage: 'localStorage'},
    },
};
