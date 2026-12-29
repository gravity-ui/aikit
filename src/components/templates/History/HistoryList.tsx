import React, {useCallback, useContext, useEffect, useMemo, useRef, useState} from 'react';

import {
    Button,
    DOMProps,
    InputControlSize,
    List,
    ListItemData,
    PlaceholderContainer,
    QAProps,
    Text,
    TextInput,
    useMobile,
    useUniqId,
} from '@gravity-ui/uikit';

import {DateLocaleConfig} from '../../../hooks';
import {useChatActivity} from '../../../hooks/useChatActivity';
import {useIsomorphicLayoutEffect} from '../../../hooks/useIsomorphicLayoutEffect';
import {useMobileControlSize} from '../../../hooks/useMobileControlSize';
import {type ChatRenameConfig, ChatType, ListItemChatData} from '../../../types';
import type {ChatActivityStore} from '../../../utils/chatActivity';
import {ChatFilterFunction, defaultChatFilter, groupChatsByDate} from '../../../utils/chatUtils';
import {block} from '../../../utils/cn';
import {IntersectionContainer} from '../../atoms/IntersectionContainer';
import {Loader} from '../../atoms/Loader';

import {HistoryChatItem} from './ChatItem';
import {DateHeaderItem} from './DateHeaderItem';
import {MessageMatch, MessageSearchStatus} from './MessageMatch';
import {orderHistoryChats} from './historyOrdering';
import {i18n} from './i18n';
import {useHistoryMobileActions} from './useHistoryMobileActions';
import {HistoryRenameContext, useHistoryRename} from './useHistoryRename';
import {
    type HistoryMessageMatch,
    type HistoryMessageSearch,
    matchKey,
    useMessageSearch,
} from './useMessageSearch';

import './History.scss';

const b = block('history');

type HistoryListItem = ListItemData<ListItemChatData | {type: 'quick-access-header'}> & {
    rowKey: string;
    match?: HistoryMessageMatch;
    quickAccess?: boolean;
};

/** Result of lazy load more callback - either array of new chats or object with chats and hasMore flag */
export type LoadMoreLazyResult = ChatType[] | {chats: ChatType[]; hasMore?: boolean};

/** Callback for lazy load more - returns only new chats, not previously loaded */
export type OnLoadMoreLazy = (offset: number) => Promise<LoadMoreLazyResult>;

/** Load mode: full (button, parent manages all data) or lazy (scroll, component accumulates data) */
export type HistoryLoadMode = 'full' | 'lazy';

/**
 * Props for the HistoryList component
 */
export interface HistoryListProps extends QAProps, DOMProps {
    /** Render search above the scrolling sidebar list. */
    inline?: boolean;
    /** Array of chat items */
    chats: ChatType[];
    /** Shared account-scoped activity store. Opening history never acknowledges responses. */
    activityStore?: ChatActivityStore;
    /** IDs of chats with at least one unanswered request for user action. */
    actionRequiredChatIds?: readonly string[];
    /** Keep existing rows stable within their pin/date group while a popup is open. */
    preserveOrder?: boolean;
    /** Controlled pinned identifiers. Omit to disable pinning. */
    pinnedChatIds?: readonly string[];
    /** Duplicate pinned chats in Quick access and show inline pin controls on desktop. */
    quickAccess?: boolean;
    /** Requests a pin state change; the application updates pinnedChatIds. */
    onPinnedChange?: (chatId: string, pinned: boolean) => void;
    /** Disable pin actions while persistence is pending. */
    pinningDisabled?: boolean;
    /** Currently selected chat */
    selectedChat?: ChatType | null;
    /** Callback when a chat is selected */
    onSelectChat?: (chat: ChatType) => void;
    /** Callback when a chat is deleted */
    onDeleteChat?: (chat: ChatType) => Promise<void>;
    confirmDeleteOnMobile?: boolean;
    /** Enables the Rename chat action and shows chat titles in the list. */
    rename?: ChatRenameConfig;
    /**
     * Callback to load more chats.
     * - Full mode: () => void - triggers load, parent updates chats prop
     * - Lazy mode: (offset) => Promise<ChatType[]|{chats,hasMore}> - returns only new chats
     */
    onLoadMore?: (() => void) | OnLoadMoreLazy;
    /** Whether there are more chats to load */
    hasMore?: boolean;
    /**
     * Load mode: 'full' (button click, parent provides all data) or 'lazy' (scroll, callback returns new data only)
     * @default 'full'
     */
    loadMode?: HistoryLoadMode;
    /** Enable search functionality */
    searchable?: boolean;
    /** Search message text instead of filtering chat labels while a query is active. */
    messageSearch?: HistoryMessageSearch;
    /** Optional action beside search, or on its own when search is hidden. */
    toolbarAction?: React.ReactNode;
    /** Group chats by date or none */
    groupBy?: 'date' | 'none';
    /** Custom dayjs format for non-relative date headers */
    dateFormat?: string;
    /** Locale for non-relative date headers */
    dateLocale?: string;
    /** Dayjs locale configuration for non-relative date headers */
    dateLocaleConfig?: DateLocaleConfig;
    /** Show the chat actions menu. */
    showActions?: boolean;
    /** Empty state placeholder */
    emptyPlaceholder?: React.ReactNode;
    /** Empty filtered state placeholder (when search returns no results) */
    emptyFilteredPlaceholder?: React.ReactNode;
    /** Focuses the composer from the default empty-history state. */
    onStartChat?: () => void;
    /** Placeholder text for the search/filter input (defaults to built-in i18n string) */
    searchPlaceholder?: string;
    /** Additional CSS class */
    className?: string;
    /** Custom filter function for search */
    filterFunction?: ChatFilterFunction;
    /** Loading state */
    loading?: boolean;
    /** Callback when chat is clicked (for closing popup in parent) */
    onChatClick?: (chat: ChatType) => void;
    /** Size of the list */
    size?: InputControlSize;
}

/**
 * HistoryList component - displays a list of chats with search, grouping, and actions
 *
 * @param props - {@link HistoryListProps}
 * @returns Rendered history list (search, grouping, lazy/full load, chat rows).
 */
export function HistoryList(props: HistoryListProps) {
    const {
        chats,
        inline = false,
        activityStore,
        actionRequiredChatIds,
        preserveOrder = false,
        selectedChat,
        pinnedChatIds,
        quickAccess = false,
        onPinnedChange,
        pinningDisabled,
        onSelectChat,
        onDeleteChat,
        rename,
        confirmDeleteOnMobile = false,
        onLoadMore,
        hasMore = false,
        loadMode = 'full',
        searchable = true,
        messageSearch,
        toolbarAction,
        groupBy = 'date',
        dateFormat,
        dateLocale,
        dateLocaleConfig,
        showActions = true,
        emptyPlaceholder,
        emptyFilteredPlaceholder,
        onStartChat,
        searchPlaceholder,
        className,
        qa,
        style,
        filterFunction = defaultChatFilter,
        loading = false,
        onChatClick,
        size: sizeProp,
    } = props;

    const openParentRename = useContext(HistoryRenameContext);
    const names = rename?.names;
    const activity = useChatActivity(activityStore);
    const orderRef = useRef<string[]>([]);
    const size = useMobileControlSize(sizeProp, 'm', 'xl');
    const isMobile = useMobile();
    const showQuickAccess = quickAccess && !isMobile;
    const showInlinePins = showQuickAccess && showActions && Boolean(onPinnedChange);
    const orderedPinnedIds = showQuickAccess ? undefined : pinnedChatIds;
    const mainPinButtons = useRef(new Map<string, HTMLButtonElement>());
    const pendingPinFocus = useRef<string>();

    const [filter, setFilter] = useState('');
    const [activeRowIndex, setActiveRowIndex] = useState<number>();
    const [searchFocused, setSearchFocused] = useState(false);
    const listId = useUniqId();
    const chatListRef = useRef<List<HistoryListItem>>(null);
    const [loadedChats, setLoadedChats] = useState<ChatType[]>([]);
    const [lazyHasMore, setLazyHasMore] = useState(hasMore);
    const [deletedChats, setDeletedChats] = useState<Set<string>>(new Set());
    const [deletingChatIds, setDeletingChatIds] = useState<ReadonlySet<string>>(() => new Set());
    const pendingDeleteIds = useRef(new Set<string>());
    const listRef = useRef<HTMLDivElement>(null);

    const loadingMoreRef = useRef(false);

    const displayChats = useMemo(() => {
        const totalChats = loadMode === 'lazy' ? [...chats, ...loadedChats] : chats;

        const filteredChats = totalChats
            .filter((chat) => !deletedChats.has(chat.id))
            .map((chat) => {
                const name = names?.get(chat.id);
                return name === undefined || name === chat.name ? chat : {...chat, name};
            });

        return orderHistoryChats(filteredChats, orderRef.current, {
            preserveOrder,
            groupBy,
            pinnedChatIds: orderedPinnedIds,
        });
    }, [
        loadMode,
        chats,
        loadedChats,
        deletedChats,
        preserveOrder,
        groupBy,
        orderedPinnedIds,
        names,
    ]);

    const localRename = useHistoryRename(openParentRename ? undefined : rename, displayChats);
    const openRename = openParentRename ?? localRename.open;
    const searchRef = useRef<HTMLInputElement>(null);
    const getSearchElement = () =>
        searchRef.current ??
        listRef.current?.querySelector<HTMLInputElement>(`.${b('filter')} input`) ??
        null;

    useEffect(() => {
        orderRef.current = displayChats.map((chat) => chat.id);
    }, [displayChats]);

    useIsomorphicLayoutEffect(() => {
        const chatId = pendingPinFocus.current;
        if (chatId === undefined || pinningDisabled || pinnedChatIds?.includes(chatId)) {
            return;
        }
        pendingPinFocus.current = undefined;

        // UIKit 7 List applies changed items in a second commit.
        const frame = requestAnimationFrame(() => {
            const pinButton = mainPinButtons.current.get(chatId);
            if (
                pinButton &&
                pinButton.ownerDocument.activeElement === pinButton.ownerDocument.body
            ) {
                pinButton.focus({preventScroll: true});
                pinButton.scrollIntoView({block: 'nearest', inline: 'nearest'});
            }
        });
        return () => cancelAnimationFrame(frame);
    }, [pinnedChatIds, pinningDisabled]);

    const displayChatsLengthRef = useRef(displayChats.length);
    displayChatsLengthRef.current = displayChats.length;

    useEffect(() => {
        if (loadMode === 'lazy') {
            setLazyHasMore(hasMore);
        }
    }, [loadMode, hasMore]);

    useEffect(() => {
        if (loadMode === 'lazy') {
            setLoadedChats([]);
        }
    }, [chats, loadMode]);

    const groupedChats = useMemo(() => {
        if (groupBy === 'none') {
            return new Map([['all', displayChats]]);
        }
        return groupChatsByDate(displayChats);
    }, [displayChats, groupBy]);

    const listItems = useMemo(() => {
        const items: HistoryListItem[] = [];

        if (orderedPinnedIds !== undefined) {
            const pinned = new Set(orderedPinnedIds);
            const ordered = [
                ...displayChats.filter((chat) => pinned.has(chat.id)),
                ...displayChats.filter((chat) => !pinned.has(chat.id)),
            ];
            let previousDate: string | undefined;
            ordered.forEach((chat) => {
                const date =
                    !pinned.has(chat.id) && chat.createTime
                        ? new Date(chat.createTime).toDateString()
                        : undefined;
                if (groupBy === 'date' && date && date !== previousDate) {
                    items.push({
                        type: 'date-header',
                        disabled: true,
                        date,
                        rowKey: `date:${date}:${chat.id}`,
                    });
                }
                previousDate = date;
                items.push({...chat, type: 'chat', rowKey: `chat:${chat.id}`});
            });
            return items;
        }

        if (showQuickAccess && pinnedChatIds?.length) {
            const pinned = new Set(pinnedChatIds);
            const pinnedChats = displayChats.filter((chat) => pinned.has(chat.id));
            if (pinnedChats.length) {
                items.push({
                    type: 'quick-access-header',
                    rowKey: 'quick-access',
                    disabled: true,
                });
                items.push(
                    ...pinnedChats.map((chat) => ({
                        ...chat,
                        type: 'chat' as const,
                        rowKey: `quick-access:${chat.id}`,
                        quickAccess: true,
                    })),
                );
            }
        }

        const sortedGroups = Array.from(groupedChats.entries()).sort(([dateA], [dateB]) => {
            if (dateA === 'all') {
                return 0;
            }
            return new Date(dateB).getTime() - new Date(dateA).getTime();
        });

        sortedGroups.forEach(([dateKey, groupChats]) => {
            if (groupChats.length === 0) {
                return;
            }

            if (groupBy === 'date' && dateKey !== 'all') {
                items.push({
                    type: 'date-header',
                    disabled: true,
                    date: dateKey,
                    rowKey: `date:${dateKey}`,
                });
            }

            groupChats.forEach((chat) => {
                items.push({
                    type: 'chat',
                    ...chat,
                    rowKey: `chat:${chat.id}`,
                });
            });
        });

        if (showQuickAccess && groupBy === 'date') {
            items.push(
                ...displayChats
                    .filter((chat) => !chat.createTime)
                    .map((chat) => ({...chat, type: 'chat' as const, rowKey: `chat:${chat.id}`})),
            );
        }

        return items;
    }, [groupedChats, groupBy, displayChats, orderedPinnedIds, pinnedChatIds, showQuickAccess]);

    const effectiveHasMore = loadMode === 'lazy' ? lazyHasMore : hasMore;

    /**
     * Unified load more handler.
     * full: fires onLoadMore(), parent manages data and hasMore
     * lazy: calls onLoadMore(offset), accumulates returned chats internally
     */
    const handleLoadMore = useCallback(async () => {
        if (!onLoadMore || loadingMoreRef.current) {
            return;
        }

        if (loadMode === 'full') {
            (onLoadMore as () => void)();
            return;
        }

        loadingMoreRef.current = true;
        try {
            const offset = displayChatsLengthRef.current;
            const result = await (onLoadMore as OnLoadMoreLazy)(offset);
            const newChats = Array.isArray(result) ? result : result.chats;
            const resultHasMore = Array.isArray(result) ? newChats.length > 0 : result.hasMore;
            setLoadedChats((prev) => [...prev, ...newChats]);
            setLazyHasMore(resultHasMore ?? newChats.length > 0);
        } catch (error) {
            // eslint-disable-next-line no-console
            console.error('HistoryList: failed to load more chats', error);
        } finally {
            loadingMoreRef.current = false;
        }
    }, [onLoadMore, loadMode]);

    const handleChatClick = (
        chat: HistoryListItem,
        _: number,
        fromKeyboard?: boolean,
        event?: React.KeyboardEvent<HTMLElement> | React.MouseEvent<HTMLElement>,
    ) => {
        if (
            chat?.type !== 'chat' ||
            (fromKeyboard && (event?.target as HTMLButtonElement)?.type === 'button')
        ) {
            return;
        }
        const selected = search && chat.match ? chat.match.chat : chat;
        onSelectChat?.(selected);
        onChatClick?.(selected);
    };

    const deleteChat = async (chat: ChatType) => {
        const pending = pendingDeleteIds.current;
        if (!onDeleteChat || pending.has(chat.id)) {
            return;
        }

        pending.add(chat.id);
        setDeletingChatIds(new Set(pending));
        try {
            await onDeleteChat(chat);
            activityStore?.deleteChat(chat.id);
            setDeletedChats((prevDeletedChats) => new Set([...prevDeletedChats, chat.id]));
        } catch (error) {
            // eslint-disable-next-line no-console
            console.error('HistoryList: failed to delete chat', error);
        } finally {
            pending.delete(chat.id);
            setDeletingChatIds(new Set(pending));
        }
    };

    const search = useMessageSearch(searchable && !loading ? messageSearch : undefined, filter);
    const hasSearch = searchable && Boolean(messageSearch ? filter.trim() : filter);
    const matches = search?.items;
    const filteredItems = useMemo<HistoryListItem[]>(() => {
        if (matches) {
            return matches
                .filter(({chat}) => !deletedChats.has(chat.id))
                .map((match) => ({
                    ...match.chat,
                    name: names?.get(match.chat.id) ?? match.chat.name,
                    type: 'chat',
                    rowKey: matchKey(match),
                    match,
                }));
        }
        if (!hasSearch) {
            return listItems;
        }
        const userFilter = filterFunction(filter);
        return listItems.filter(
            (item) => item.type === 'chat' && !item.quickAccess && userFilter(item),
        );
    }, [listItems, hasSearch, filter, filterFunction, matches, deletedChats, names]);
    const selectedItemIndex = filteredItems.findIndex(
        (item) => item.type === 'chat' && item.id === selectedChat?.id,
    );
    const {getRowActions, actionSheet} = useHistoryMobileActions({
        enabled: isMobile && showActions,
        confirmDelete: confirmDeleteOnMobile,
        getChat: (id) => (loading ? undefined : displayChats.find((chat) => chat.id === id)),
        size,
        pinnedChatIds,
        pinningDisabled,
        onPinnedChange,
        rename,
        deleteChat: onDeleteChat ? deleteChat : undefined,
        deletingChatIds,
        getFocusFallback: (renaming) => (renaming ? getSearchElement() : null) ?? listRef.current,
    });

    const renderItem = (item: HistoryListItem, isActive: boolean) => {
        if (item.type === 'quick-access-header') {
            return (
                <div className={b('date-header')}>
                    <Text as="h3" variant="body-1" color="secondary" className={b('heading')}>
                        {i18n('quick-access')}
                    </Text>
                </div>
            );
        }
        if (item.type === 'date-header') {
            return (
                <DateHeaderItem
                    key={`date-${item.date}`}
                    date={item.date}
                    format={dateFormat}
                    locale={dateLocale}
                    localeConfig={dateLocaleConfig}
                />
            );
        }

        if (item.match && search) {
            return <MessageMatch name={item.name} text={item.match.text} query={search.query} />;
        }

        return (
            <HistoryChatItem
                key={item.id}
                chat={item}
                activity={activity.chats[item.id]}
                showActivity={Boolean(activityStore)}
                actionRequired={actionRequiredChatIds?.includes(item.id)}
                showActions={showActions}
                pinned={pinnedChatIds?.includes(item.id)}
                onPinnedChange={pinnedChatIds === undefined ? undefined : onPinnedChange}
                pinningDisabled={pinningDisabled}
                hidePinIndicator={showQuickAccess && !hasSearch}
                inlinePin={
                    showInlinePins && pinnedChatIds !== undefined
                        ? {
                              buttonRef: item.quickAccess
                                  ? undefined
                                  : (node) => {
                                        if (node) {
                                            mainPinButtons.current.set(item.id, node);
                                        } else {
                                            mainPinButtons.current.delete(item.id);
                                        }
                                    },
                              beforeChange: item.quickAccess
                                  ? (keyboard) => {
                                        if (keyboard) {
                                            pendingPinFocus.current = item.id;
                                        }
                                    }
                                  : undefined,
                          }
                        : undefined
                }
                onRenameClick={
                    openRename &&
                    ((chat, trigger) =>
                        openRename(chat, trigger, () => getSearchElement() ?? listRef.current))
                }
                preferChatName={Boolean(rename)}
                onDeleteClick={onDeleteChat ? (_, chat) => deleteChat(chat) : undefined}
                deleting={deletingChatIds.has(item.id)}
                mobileActions={getRowActions(item.id)}
                isActive={isActive}
                size={sizeProp}
            />
        );
    };

    const firstMatch = search ? filteredItems[0]?.rowKey : undefined;
    useEffect(() => {
        if (search?.query) {
            chatListRef.current?.activateItem(firstMatch ? 0 : undefined, false);
        }
    }, [firstMatch, search?.query]);

    const clearActiveRow = () => chatListRef.current?.activateItem(undefined, false);

    const activeSearchRow =
        activeRowIndex === undefined ? undefined : filteredItems[activeRowIndex];
    const searchLabel =
        searchPlaceholder ?? i18n(messageSearch ? 'message-search' : 'search-placeholder');
    const searchHintId = `${listId}-search-hint`;

    const emptyContent = hasSearch
        ? (emptyFilteredPlaceholder ?? i18n('empty-filtered-state'))
        : (emptyPlaceholder ?? i18n('empty-state'));
    const showPlaceholder = !search || !(search.loading || search.error || search.more);
    const finalEmptyPlaceholder =
        typeof emptyContent === 'string' ? (
            <PlaceholderContainer
                className={b('empty')}
                size="s"
                direction="column"
                image={false}
                title={emptyContent}
                actions={
                    !hasSearch && !effectiveHasMore && onStartChat
                        ? [{text: i18n('action-start-chat'), view: 'action', onClick: onStartChat}]
                        : undefined
                }
            />
        ) : (
            emptyContent
        );

    return (
        <div
            className={b('container', className)}
            data-qa={qa}
            style={style}
            ref={listRef}
            tabIndex={-1}
        >
            {((inline && searchable && !loading) || toolbarAction) && (
                <div className={b('filter', {inline, 'with-action': Boolean(toolbarAction)})}>
                    {inline && searchable && !loading && (
                        <React.Fragment>
                            <TextInput
                                className={toolbarAction ? b('filter-input') : undefined}
                                size={size}
                                value={filter}
                                hasClear
                                placeholder={searchLabel}
                                controlRef={searchRef}
                                onUpdate={(query) => {
                                    setFilter(query);
                                    clearActiveRow();
                                }}
                                onKeyDown={(event) => chatListRef.current?.onKeyDown(event)}
                                onFocus={() => setSearchFocused(true)}
                                onBlur={() => {
                                    setSearchFocused(false);
                                    clearActiveRow();
                                }}
                                controlProps={{
                                    role: 'searchbox',
                                    'aria-label': searchLabel,
                                    'aria-controls': listId,
                                    'aria-describedby': searchHintId,
                                }}
                            />
                            <span className={b('screen-reader-only')} id={searchHintId}>
                                {i18n('search-keyboard-hint')}
                            </span>
                            <span className={b('screen-reader-only')} role="status">
                                {searchFocused && activeSearchRow?.type === 'chat'
                                    ? activeSearchRow.name
                                    : null}
                            </span>
                        </React.Fragment>
                    )}
                    {toolbarAction}
                </div>
            )}
            <div className={b('list-wrapper')}>
                {loading ? (
                    <div className={b('loader-wrapper')}>
                        <Loader view="loading" />
                    </div>
                ) : (
                    <React.Fragment>
                        <List<HistoryListItem>
                            ref={chatListRef}
                            id={inline && searchable ? listId : undefined}
                            onChangeActive={inline && searchable ? setActiveRowIndex : undefined}
                            size={size}
                            items={filteredItems}
                            itemHeight={search ? 60 : undefined}
                            itemKey={(item) => item.rowKey}
                            renderItem={renderItem}
                            virtualized={false}
                            filterable={searchable && !inline}
                            filter={filter}
                            onFilterUpdate={setFilter}
                            filterPlaceholder={searchLabel}
                            filterClassName={b('filter')}
                            emptyPlaceholder={showPlaceholder ? finalEmptyPlaceholder : null}
                            selectedItemIndex={selectedItemIndex}
                            itemsClassName={b('list')}
                            itemClassName={b('list-item')}
                            onItemClick={handleChatClick}
                        />
                        {search && (
                            <MessageSearchStatus
                                search={search}
                                focusSearch={() => getSearchElement()?.focus()}
                            />
                        )}
                        {!search && loadMode === 'lazy' && effectiveHasMore && onLoadMore && (
                            <IntersectionContainer
                                key={displayChats.length}
                                onIntersect={handleLoadMore}
                                className={b('lazy-loader')}
                            >
                                <Loader view="loading" />
                            </IntersectionContainer>
                        )}
                    </React.Fragment>
                )}
            </div>

            {!search && loadMode === 'full' && hasMore && onLoadMore && (
                <Button view="flat-action" size="m" width="max" onClick={handleLoadMore}>
                    {i18n('action-load-more')}
                </Button>
            )}
            {localRename.dialog}
            {actionSheet}
        </div>
    );
}
