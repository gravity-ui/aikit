import React, {useEffect, useRef, useState} from 'react';

import {Pin} from '@gravity-ui/icons';
import {Icon, InputControlSize, Spin, Text, Tooltip, useMobile} from '@gravity-ui/uikit';

import {useIsomorphicLayoutEffect} from '../../../hooks/useIsomorphicLayoutEffect';
import {resolveMobileControlSize} from '../../../hooks/useMobileControlSize';
import {ChatType} from '../../../types';
import type {ChatActivity} from '../../../utils/chatActivity';
import {block} from '../../../utils/cn';

import {ChatActionsMenu, type MobileChatActions, useChatActions} from './ChatActionsMenu';
import {i18n} from './i18n';

const b = block('history');

/**
 * Props for ChatItem component
 */
export interface ChatItemProps {
    chat: ChatType;
    activity?: ChatActivity;
    showActivity?: boolean;
    showActions: boolean;
    pinned?: boolean;
    onPinnedChange?: (chatId: string, pinned: boolean) => void;
    pinningDisabled?: boolean;
    isActive?: boolean;
    onDeleteClick?: (e: React.MouseEvent, chat: ChatType) => Promise<void>;
    /** Size of the menu button (default: `s`, `xl` in mobile mode) */
    size?: InputControlSize;
}

/**
 * Chat item with a menu button visible on hover, focus, or mobile.
 *
 * @returns React element
 */
export function ChatItem({onDeleteClick, ...props}: ChatItemProps) {
    const [deleting, setDeleting] = useState(false);
    const handleDeleteClick: ChatItemProps['onDeleteClick'] =
        onDeleteClick &&
        (async (event, chat) => {
            try {
                setDeleting(true);
                await onDeleteClick(event, chat);
            } finally {
                setDeleting(false);
            }
        });

    return <HistoryChatItem {...props} deleting={deleting} onDeleteClick={handleDeleteClick} />;
}

export function HistoryChatItem({
    chat,
    activity,
    showActivity,
    showActions,
    isActive,
    onDeleteClick,
    size,
    pinned,
    onPinnedChange,
    pinningDisabled,
    mobileActions,
    deleting,
}: ChatItemProps & {deleting: boolean; mobileActions?: MobileChatActions}) {
    const isDeleteProcessing = deleting || Boolean(mobileActions?.loading);
    const [hasOverflow, setHasOverflow] = useState(false);
    const hasDeleteAction = Boolean(onDeleteClick);
    const labelRef = useRef<HTMLDivElement>(null);
    const actionsTriggerRef = useRef<HTMLButtonElement>(null);
    const hadTriggerFocus = useRef(false);
    const chatLabel = chat.lastMessage || chat.name;
    const showGeneratingIndicator = Boolean(showActivity && activity?.isGenerating);
    const showUnreadIndicator = Boolean(
        showActivity && !showGeneratingIndicator && activity?.hasUnread,
    );
    const isMobile = useMobile();
    const actionSize = resolveMobileControlSize({
        size,
        desktopDefault: 's',
        mobileDefault: 'xl',
        isMobile,
    });
    const handleClick = (e: React.MouseEvent<HTMLDivElement, MouseEvent>) => {
        if (isDeleteProcessing || !e.currentTarget.contains(e.target as Node)) {
            e.stopPropagation();
        }
    };

    const actions = useChatActions({
        pinned,
        pinningDisabled,
        disabled: isDeleteProcessing,
        onPin: onPinnedChange && (() => onPinnedChange(chat.id, !pinned)),
        onDelete: onDeleteClick && ((event) => onDeleteClick(event, chat)),
    });
    const showMenu = (showActions && actions.length > 0) || isDeleteProcessing;

    useEffect(() => {
        const label = labelRef.current;
        setHasOverflow(Boolean(label && label.scrollWidth > label.clientWidth));
    }, [
        chatLabel,
        hasDeleteAction,
        pinned,
        showMenu,
        showGeneratingIndicator,
        showUnreadIndicator,
    ]);

    useIsomorphicLayoutEffect(() => {
        const trigger = actionsTriggerRef.current;
        // Moving the row between pin groups can blur its button.
        if (
            trigger &&
            hadTriggerFocus.current &&
            trigger.ownerDocument.activeElement === trigger.ownerDocument.body
        ) {
            trigger.focus({preventScroll: true});
        }
        return () => {
            hadTriggerFocus.current = Boolean(
                trigger && trigger.ownerDocument.activeElement === trigger,
            );
        };
    }, [pinned, showMenu]);

    const label = (
        <div className={b('chat-content')}>
            <Text variant="body-1" ref={labelRef}>
                {chatLabel}
            </Text>
        </div>
    );

    return (
        <div
            className={b('chat-item', {
                active: isActive,
                mobile: isMobile,
                ['with-delete']: hasDeleteAction,
                ['is-delete-processing']: isDeleteProcessing,
            })}
            onClick={handleClick}
            onKeyDown={(event) => {
                // A portaled menu owns its keyboard events, including Space for activation.
                if (event.key !== 'Escape' && !event.currentTarget.contains(event.target as Node)) {
                    event.stopPropagation();
                }
            }}
            onFocus={(event) => {
                if (!event.currentTarget.contains(event.target)) {
                    event.stopPropagation();
                }
            }}
        >
            {showUnreadIndicator && (
                <span className={b('activity-slot')}>
                    <Tooltip content={i18n('activity-unread')}>
                        <span
                            className={b('unread-dot')}
                            role="img"
                            aria-label={i18n('activity-unread')}
                        />
                    </Tooltip>
                </span>
            )}
            {pinned && (
                <span role="img" aria-label={i18n('pinned')}>
                    <Icon data={Pin} size={16} />
                </span>
            )}
            {hasOverflow ? (
                <Tooltip content={chatLabel} openDelay={300}>
                    {label}
                </Tooltip>
            ) : (
                label
            )}

            {showGeneratingIndicator && (
                <span className={b('activity-slot')}>
                    <Tooltip content={i18n('activity-generating')}>
                        <span role="img" aria-label={i18n('activity-generating')}>
                            <Spin size="xs" />
                        </span>
                    </Tooltip>
                </span>
            )}
            {showMenu ? (
                <ChatActionsMenu
                    actions={actions}
                    triggerRef={actionsTriggerRef}
                    size={actionSize}
                    loading={isDeleteProcessing}
                    mobileActions={mobileActions}
                />
            ) : null}
        </div>
    );
}
