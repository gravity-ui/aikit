import {useEffect, useRef, useState} from 'react';

import {ClockArrowRotateLeft} from '@gravity-ui/icons';
import {Icon, MobileProvider, useMobile} from '@gravity-ui/uikit';
import type {Meta, StoryObj} from '@storybook/react-webpack5';

import {History, HistoryProps} from '..';
import {ContentWrapper} from '../../../../demo/ContentWrapper';
import {usePinnedChatsStore} from '../../../../hooks';
import {ChatType} from '../../../../types';
import {createLocalStoragePinnedChatsStore, createPinnedChatsStore} from '../../../../utils';
import {ActionButton} from '../../../atoms/ActionButton';

import MDXDocs from './Docs.mdx';

export default {
    title: 'templates/History',
    component: History,
    parameters: {
        docs: {
            page: MDXDocs,
        },
    },
} as Meta;

type Story = StoryObj<typeof History>;

// Generate mock chats
const generateMockChats = (count: number): ChatType[] => {
    const now = new Date();
    const chats: ChatType[] = [];

    for (let i = 0; i < count; i++) {
        const daysAgo = Math.floor(i / 3); // Group 3 chats per day
        const date = new Date(now);
        date.setDate(date.getDate() - daysAgo);

        chats.push({
            id: `chat-${i}`,
            name: `Chat ${i + 1}`,
            createTime: date.toISOString(),
            lastMessage:
                i % 3 === 0
                    ? `Looooooooong last message for example ellipsis from chat ${i + 1}`
                    : `Last message from chat ${i + 1}`,
            metadata: {},
        });
    }

    return chats;
};

const mockChats = generateMockChats(15);

// Wrapper component that includes trigger button, state, and History
type HistoryWithTriggerProps = Omit<HistoryProps, 'open' | 'onOpenChange' | 'anchorElement'> & {
    initialOpen?: boolean;
};

function HistoryWithTrigger({initialOpen = true, ...props}: HistoryWithTriggerProps) {
    const [open, setOpen] = useState(false);
    const anchorRef = useRef<HTMLButtonElement>(null);
    const setInitialOpen = useRef(false);
    const isMobile = useMobile();

    useEffect(() => {
        if (initialOpen && !open && anchorRef.current && !setInitialOpen.current) {
            setOpen(true);
            setInitialOpen.current = true;
        }
    }, [initialOpen, open, anchorRef.current, setInitialOpen.current]);

    return (
        <div style={{paddingLeft: isMobile ? '0' : '400px'}}>
            <ActionButton
                ref={anchorRef}
                view="flat"
                size="m"
                onClick={() => setOpen(!open)}
                tooltipTitle="Chat History"
            >
                <Icon data={ClockArrowRotateLeft} size={16} />
            </ActionButton>
            <History
                {...props}
                open={open}
                onOpenChange={setOpen}
                anchorElement={anchorRef.current}
            />
        </div>
    );
}

const defaultDecorators = [
    (Story) => (
        <ContentWrapper width="600px" height="800px">
            <Story />
        </ContentWrapper>
    ),
] satisfies Story['decorators'];

const mobileDecorators = [
    (Story) => (
        <MobileProvider mobile={true}>
            <ContentWrapper width="100%" height="700px">
                <Story />
            </ContentWrapper>
        </MobileProvider>
    ),
] satisfies Story['decorators'];

export const Playground: Story = {
    args: {
        chats: mockChats,
        searchable: true,
        groupBy: 'date',
        showActions: true,
        onSelectChat: (chat) => {
            // eslint-disable-next-line no-console
            console.log('Selected chat:', chat);
        },
        onDeleteChat: (chat) => {
            // eslint-disable-next-line no-console
            console.log('Delete chat:', chat);
            return Promise.resolve();
        },
    },
    render: (args) => <HistoryWithTrigger {...args} />,
    decorators: defaultDecorators,
};

export const WithSelectedChat: Story = {
    args: {
        chats: mockChats,
        selectedChat: mockChats[2],
        searchable: true,
        groupBy: 'date',
        showActions: true,
        onSelectChat: (chat) => {
            // eslint-disable-next-line no-console
            console.log('Selected chat:', chat);
        },
    },
    render: (args) => <HistoryWithTrigger {...args} />,
    decorators: defaultDecorators,
};

export const WithLoadMore: Story = {
    args: {
        searchable: true,
        groupBy: 'date',
        showActions: true,
        onSelectChat: (chat) => {
            // eslint-disable-next-line no-console
            console.log('Selected chat:', chat);
        },
    },
    render: (args) => {
        const [chats, setChats] = useState(mockChats.slice(0, 6));
        const [hasMore, setHasMore] = useState(true);

        const handleLoadMore = () => {
            // eslint-disable-next-line no-console
            console.log('Loading more chats...');
            const currentLength = chats.length;
            const nextChats = mockChats.slice(0, currentLength + 6);
            setChats(nextChats);
            if (nextChats.length >= mockChats.length) {
                setHasMore(false);
            }
        };

        return (
            <HistoryWithTrigger
                {...args}
                chats={chats}
                hasMore={hasMore}
                onLoadMore={handleLoadMore}
                loadMode="full"
            />
        );
    },
    decorators: defaultDecorators,
};

const mockChatsForLazy = generateMockChats(45);

export const WithLazyLoadMore: Story = {
    args: {
        searchable: true,
        groupBy: 'date',
        showActions: true,
        onSelectChat: (chat) => {
            // eslint-disable-next-line no-console
            console.log('Selected chat:', chat);
        },
    },
    render: (args) => {
        const initialChats = mockChatsForLazy.slice(0, 6);

        const handleLoadMoreLazy = async (offset: number) => {
            // eslint-disable-next-line no-console
            console.log('Lazy loading from offset:', offset);
            await new Promise((r) => setTimeout(r, 500));
            const newChats = mockChatsForLazy.slice(offset, offset + 6);
            const hasMore = offset + newChats.length < mockChatsForLazy.length;
            return {chats: newChats, hasMore};
        };

        return (
            <HistoryWithTrigger
                {...args}
                chats={initialChats}
                hasMore={true}
                onLoadMore={handleLoadMoreLazy}
                loadMode="lazy"
            />
        );
    },
    decorators: defaultDecorators,
};

export const WithoutSearch: Story = {
    args: {
        chats: mockChats,
        searchable: false,
        groupBy: 'date',
        showActions: true,
        onSelectChat: (chat) => {
            // eslint-disable-next-line no-console
            console.log('Selected chat:', chat);
        },
    },
    render: (args) => <HistoryWithTrigger {...args} />,
    decorators: defaultDecorators,
};

export const WithoutGrouping: Story = {
    args: {
        chats: mockChats,
        searchable: true,
        groupBy: 'none',
        showActions: true,
        onSelectChat: (chat) => {
            // eslint-disable-next-line no-console
            console.log('Selected chat:', chat);
        },
    },
    render: (args) => <HistoryWithTrigger {...args} />,
    decorators: defaultDecorators,
};

export const WithoutActions: Story = {
    args: {
        chats: mockChats,
        searchable: true,
        groupBy: 'date',
        showActions: false,
        onSelectChat: (chat) => {
            // eslint-disable-next-line no-console
            console.log('Selected chat:', chat);
        },
    },
    render: (args) => <HistoryWithTrigger {...args} />,
    decorators: defaultDecorators,
};

export const EmptyState: Story = {
    args: {
        chats: [],
        searchable: true,
        groupBy: 'date',
        showActions: true,
    },
    render: (args) => <HistoryWithTrigger {...args} />,
    decorators: defaultDecorators,
};

export const WithLoadMoreAndDelete: Story = {
    args: {
        chats: mockChats,
        searchable: true,
        groupBy: 'date',
        showActions: true,
        hasMore: true,
        onSelectChat: (chat) => {
            // eslint-disable-next-line no-console
            console.log('Selected chat:', chat);
        },
        onDeleteChat: (chat) => {
            // eslint-disable-next-line no-console
            console.log('Delete chat:', chat);
            return Promise.resolve();
        },
        onLoadMore: () => {
            // eslint-disable-next-line no-console
            console.log('Load more chats');
        },
    },
    render: (args) => <HistoryWithTrigger {...args} />,
    decorators: defaultDecorators,
};

export const Interactive: Story = {
    args: {
        searchable: true,
        groupBy: 'date',
        showActions: true,
    },
    render: (args) => {
        const [chats, setChats] = useState(mockChats);
        const [selectedChat, setSelectedChat] = useState<ChatType | null>(null);

        const handleDeleteChat = (chat: ChatType) => {
            setChats((prev) => prev.filter((c) => c.id !== chat.id));
            if (selectedChat?.id === chat.id) {
                setSelectedChat(null);
            }
            return Promise.resolve();
        };

        return (
            <HistoryWithTrigger
                {...args}
                chats={chats}
                selectedChat={selectedChat}
                onSelectChat={setSelectedChat}
                onDeleteChat={handleDeleteChat}
            />
        );
    },
    decorators: defaultDecorators,
};

export const WithCustomEmptyPlaceholder: Story = {
    args: {
        chats: [],
        searchable: true,
        groupBy: 'date',
        showActions: true,
        emptyPlaceholder: (
            <div
                style={{
                    padding: '40px',
                    color: '#999',
                    width: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                }}
            >
                <div
                    style={{
                        fontSize: '48px',
                        height: '48px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginBottom: '16px',
                    }}
                >
                    💬
                </div>
                <div
                    style={{
                        fontSize: '16px',
                        fontWeight: 'bold',
                        marginBottom: '8px',
                    }}
                >
                    No conversations yet
                </div>
                <div style={{fontSize: '14px'}}>Start a new chat to begin</div>
            </div>
        ),
    },
    render: (args) => <HistoryWithTrigger {...args} />,
    decorators: defaultDecorators,
};

export const WithCustomFilter: Story = {
    args: {
        chats: mockChats,
        searchable: true,
        groupBy: 'date',
        showActions: true,
        onSelectChat: (chat) => {
            // eslint-disable-next-line no-console
            console.log('Selected chat:', chat);
        },
        // Custom filter that searches only in chat names (not in messages)
        filterFunction: (filter: string) => (item) => {
            if (item.type === 'date-header') {
                return true;
            }
            if (item.type === 'chat') {
                return item.name.toLowerCase().includes(filter.toLowerCase());
            }
            return true;
        },
    },
    render: (args) => <HistoryWithTrigger {...args} />,
    decorators: defaultDecorators,
};

/**
 * In mobile mode the history is shown in a bottom sheet instead of a popup,
 * and chat menu buttons are always visible for touch input.
 */
export const MobileSheet: Story = {
    args: {
        chats: mockChats,
        searchable: true,
        groupBy: 'date',
        showActions: true,
        onSelectChat: (chat) => {
            // eslint-disable-next-line no-console
            console.log('Selected chat:', chat);
        },
        onDeleteChat: (chat) => {
            // eslint-disable-next-line no-console
            console.log('Delete chat:', chat);
            return Promise.resolve();
        },
    },
    render: (args) => <HistoryWithTrigger {...args} />,
    decorators: mobileDecorators,
};

export const MobileSheetEmptyState: Story = {
    args: {
        chats: [],
        searchable: true,
        groupBy: 'date',
        showActions: true,
    },
    render: (args) => <HistoryWithTrigger {...args} />,
    decorators: mobileDecorators,
};

export const NotForceOpen: Story = {
    args: {
        chats: mockChats,
        searchable: true,
        groupBy: 'date',
        showActions: true,
        onSelectChat: (chat) => {
            // eslint-disable-next-line no-console
            console.log('Selected chat:', chat);
        },
        onDeleteChat: (chat) => {
            // eslint-disable-next-line no-console
            console.log('Delete chat:', chat);
            return Promise.resolve();
        },
    },
    render: (args) => <HistoryWithTrigger initialOpen={false} {...args} />,
    decorators: defaultDecorators,
};

export const Loading: Story = {
    args: {
        chats: [],
        loading: true,
        searchable: true,
        groupBy: 'date',
        showActions: true,
    },
    render: (args) => <HistoryWithTrigger {...args} />,
    decorators: defaultDecorators,
};

export const DeleteChat: Story = {
    args: {
        chats: mockChats,
        searchable: false,
        groupBy: 'date',
        showActions: true,
        onSelectChat: (chat) => {
            // eslint-disable-next-line no-console
            console.log('Selected chat:', chat);
        },
        onDeleteChat: (chat) => {
            return new Promise((resolve) => {
                setTimeout(() => {
                    resolve();
                }, 1000);
                // eslint-disable-next-line no-console
                console.log('Delete chat:', chat);
            });
        },
    },
    render: (args) => <HistoryWithTrigger initialOpen={false} {...args} />,
    decorators: defaultDecorators,
};

export const PinnedChats: Story = {
    args: {chats: mockChats},
    render: (args) => {
        const [pinnedChatIds, setPinnedChatIds] = useState<readonly string[]>(['chat-4', 'chat-8']);
        return (
            <HistoryWithTrigger
                {...args}
                onDeleteChat={async (chat) => {
                    setPinnedChatIds((ids) => ids.filter((id) => id !== chat.id));
                }}
                pinnedChatIds={pinnedChatIds}
                onPinnedChange={(id, pinned) =>
                    setPinnedChatIds((ids) =>
                        pinned ? [...ids, id] : ids.filter((item) => item !== id),
                    )
                }
            />
        );
    },
    decorators: defaultDecorators,
};

export const PinnedChatsMobile: Story = {
    ...PinnedChats,
    args: {...PinnedChats.args, confirmDeleteOnMobile: true},
    decorators: mobileDecorators,
};

export const LocalPinnedChats: Story = {
    args: {chats: mockChats},
    render: (args) => {
        const [store] = useState(() =>
            createLocalStoragePinnedChatsStore('aikit-storybook:pinned-chats'),
        );
        const {pinnedChatIds, setPinned, isLoading, error} = usePinnedChatsStore(store);
        return (
            <>
                {Boolean(error) && <div role="alert">Could not persist pinned chats.</div>}
                <HistoryWithTrigger
                    {...args}
                    pinnedChatIds={pinnedChatIds}
                    onPinnedChange={setPinned}
                    pinningDisabled={isLoading}
                />
            </>
        );
    },
    decorators: defaultDecorators,
};

export const ServerPinnedChats: Story = {
    args: {chats: mockChats},
    render: (args) => {
        const [store] = useState(() =>
            createPinnedChatsStore({
                load: async () => ['chat-4', 'chat-8'],
                // Simulate the latency of an application-provided save callback.
                save: () => new Promise<void>((resolve) => setTimeout(resolve, 600)),
            }),
        );
        const {pinnedChatIds, setPinned, isLoading, error} = usePinnedChatsStore(store);
        return (
            <>
                {Boolean(error) && <div role="alert">Could not persist pinned chats.</div>}
                <HistoryWithTrigger
                    {...args}
                    pinnedChatIds={pinnedChatIds}
                    onPinnedChange={setPinned}
                    pinningDisabled={isLoading}
                />
            </>
        );
    },
    decorators: defaultDecorators,
};

const planning = {id: 'planning', name: 'Release planning', createTime: null};
const operations = {id: 'ops', name: 'Operations', createTime: null};
const archive = {id: 'archive', name: 'Archived project', createTime: null};
const searchableMessages = [
    {chat: planning, messageId: '1', text: 'Schedule the migration before the freeze.'},
    {chat: operations, messageId: '1', text: 'Migration checklist and rollback steps'},
    {chat: planning, messageId: '2', text: 'Review the migration plan with the team.'},
    {chat: archive, messageId: '1', text: 'Database migration reports'},
];

export const MessageSearch: Story = {
    args: {
        chats: [planning, operations],
        groupBy: 'none',
        messageSearch: {messages: searchableMessages.slice(0, 3), pageSize: 2},
    },
    render: (args) => <HistoryWithTrigger {...args} />,
    decorators: defaultDecorators,
};

export const ServerMessageSearch: Story = {
    ...MessageSearch,
    args: {
        ...MessageSearch.args,
        messageSearch: {
            search: async ({query, cursor, signal}) => {
                await new Promise((resolve) => setTimeout(resolve, 350));
                signal.throwIfAborted();
                const matches = searchableMessages.filter(({text}) =>
                    text.toLowerCase().includes(query.toLowerCase()),
                );
                const offset = Number(cursor ?? 0);
                return {
                    items: matches.slice(offset, offset + 2),
                    nextCursor: matches.length > offset + 2 ? String(offset + 2) : undefined,
                };
            },
        },
    },
};

export const MobileMessageSearch: Story = {
    ...MessageSearch,
    decorators: mobileDecorators,
};
