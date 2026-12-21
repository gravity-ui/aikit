import React, {useEffect, useRef, useState} from 'react';

import {Pin, PinSlash} from '@gravity-ui/icons';
import {Button, Icon, InputControlSize, Spin, Text, Tooltip, useMobile} from '@gravity-ui/uikit';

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
    actionRequired?: boolean;
    showActions: boolean;
    pinned?: boolean;
    onPinnedChange?: (chatId: string, pinned: boolean) => void;
    pinningDisabled?: boolean;
    isActive?: boolean;
    onRenameClick?: (chat: ChatType, trigger: HTMLButtonElement | null) => void;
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
    actionRequired = false,
    showActions,
    isActive,
    onRenameClick,
    onDeleteClick,
    size,
    pinned,
    onPinnedChange,
    pinningDisabled,
    mobileActions,
    hidePinIndicator,
    preferChatName,
    inlinePin,
    deleting,
}: ChatItemProps & {
    deleting: boolean;
    mobileActions?: MobileChatActions;
    hidePinIndicator?: boolean;
    preferChatName?: boolean;
    inlinePin?: {
        buttonRef?: React.Ref<HTMLButtonElement>;
        beforeChange?: (keyboard: boolean) => void;
    };
}) {
    const isDeleteProcessing = deleting || Boolean(mobileActions?.loading);
    const [hasOverflow, setHasOverflow] = useState(false);
    const hasDeleteAction = Boolean(onDeleteClick);
    const labelRef = useRef<HTMLSpanElement>(null);
    const actionsTriggerRef = useRef<HTMLButtonElement>(null);
    const hadTriggerFocus = useRef(false);
    const chatLabel = preferChatName
        ? chat.name || chat.lastMessage
        : chat.lastMessage || chat.name;
    const showGeneratingIndicator = !actionRequired && showActivity && activity?.isGenerating;
    const showDot =
        actionRequired || (showActivity && !showGeneratingIndicator && activity?.hasUnread);
    const dotLabel = actionRequired ? i18n('activity-action-required') : i18n('activity-unread');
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

    const pinTitle = i18n(pinned ? 'action-unpin' : 'action-pin');
    const togglePin = onPinnedChange && (() => onPinnedChange(chat.id, !pinned));
    const actions = useChatActions({
        pinned,
        pinningDisabled,
        disabled: isDeleteProcessing,
        onPin: inlinePin ? undefined : togglePin,
        onRename:
            onRenameClick &&
            (() => {
                actionsTriggerRef.current?.focus({preventScroll: true});
                onRenameClick(chat, actionsTriggerRef.current);
            }),
        onDelete: onDeleteClick && ((event) => onDeleteClick(event, chat)),
    });
    const showMenu = (showActions && actions.length > 0) || isDeleteProcessing;

    useEffect(() => {
        const label = labelRef.current;
        if (!label) {
            return undefined;
        }
        const measure = () => setHasOverflow(label.scrollWidth > label.clientWidth);
        measure();
        if (typeof ResizeObserver === 'undefined') {
            return undefined;
        }
        const observer = new ResizeObserver(measure);
        observer.observe(label);
        return () => observer.disconnect();
    }, [chatLabel]);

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
        <Tooltip content={chatLabel} openDelay={300} disabled={!hasOverflow}>
            <Text as="span" className={b('chat-label')} variant="body-1" ref={labelRef}>
                {chatLabel}
            </Text>
        </Tooltip>
    );

    return (
        <div
            className={b('chat-item', {
                active: isActive,
                mobile: isMobile,
                ['with-delete']: hasDeleteAction,
                ['with-inline-pin']: Boolean(inlinePin && togglePin),
                ['with-menu']: showMenu,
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
            {pinned && !hidePinIndicator && (
                <span className={b('pin-indicator')} role="img" aria-label={i18n('pinned')}>
                    <Icon data={Pin} size={16} />
                </span>
            )}
            <div className={b('chat-content')}>
                {label}
                {showDot && (
                    <span className={b('activity-slot', {dot: true})}>
                        <Tooltip content={dotLabel}>
                            <span
                                className={b('activity-dot', {'action-required': actionRequired})}
                                role="img"
                                aria-label={dotLabel}
                            />
                        </Tooltip>
                    </span>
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
            </div>
            <div className={b('row-actions')}>
                {inlinePin && togglePin && (
                    <Button
                        ref={inlinePin.buttonRef}
                        view="flat"
                        size={actionSize}
                        className={b('actions-trigger')}
                        aria-label={pinTitle}
                        title={pinTitle}
                        disabled={isDeleteProcessing}
                        aria-disabled={pinningDisabled || undefined}
                        onClick={(event) => {
                            event.stopPropagation();
                            if (pinningDisabled) {
                                return;
                            }
                            inlinePin.beforeChange?.(event.detail === 0);
                            togglePin();
                        }}
                        onKeyDown={(event) => {
                            if (event.key === ' ' || event.key === 'Enter') {
                                event.stopPropagation();
                            }
                        }}
                    >
                        <Icon data={pinned ? PinSlash : Pin} />
                    </Button>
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
        </div>
    );
}
