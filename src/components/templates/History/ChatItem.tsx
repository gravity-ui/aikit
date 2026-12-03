import React, {useEffect, useRef, useState} from 'react';

import {Pin, PinSlash, TrashBin} from '@gravity-ui/icons';
import {
    Icon,
    InputControlSize,
    Spin,
    Text,
    Tooltip,
    useLayoutEffect,
    useMobile,
} from '@gravity-ui/uikit';

import {resolveMobileControlSize} from '../../../hooks/useMobileControlSize';
import {ChatType} from '../../../types';
import type {ChatActivity} from '../../../utils/chatActivity';
import {block} from '../../../utils/cn';

import {type ChatAction, ChatActionsMenu} from './ChatActionsMenu';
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
    /** Row actions participate in Tab navigation only with an external search focus owner. */
    actionTabIndex?: 0 | -1;
    onDeleteClick?: (e: React.MouseEvent, chat: ChatType) => Promise<void>;
    /** Size of the menu button (default: `s`, `xl` in mobile mode) */
    size?: InputControlSize;
}

/**
 * Chat item with a menu button visible on hover, focus, or mobile.
 *
 * @returns React element
 */
export function ChatItem({
    chat,
    activity,
    showActivity,
    showActions,
    isActive,
    actionTabIndex,
    onDeleteClick,
    size,
    pinned,
    onPinnedChange,
    pinningDisabled,
}: ChatItemProps) {
    const {t} = i18n.useTranslation();
    const [isDeleteProcessing, setIsDeleteProcessing] = useState(false);
    const [hasOverflow, setHasOverflow] = useState(false);
    const labelRef = useRef<HTMLDivElement>(null);
    const actionsTriggerRef = useRef<HTMLButtonElement>(null);
    const hadTriggerFocus = useRef(false);
    const chatLabel = chat.lastMessage || chat.name;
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

    const actions: ChatAction[] = [];
    if (onPinnedChange) {
        actions.push({
            id: 'pin',
            label: t(pinned ? 'action-unpin' : 'action-pin'),
            icon: <Icon data={pinned ? PinSlash : Pin} />,
            disabled: pinningDisabled || isDeleteProcessing,
            onClick: () => onPinnedChange(chat.id, !pinned),
        });
    }
    if (onDeleteClick) {
        actions.push({
            id: 'delete',
            label: t('action-delete'),
            icon: <Icon data={TrashBin} />,
            theme: 'danger',
            disabled: isDeleteProcessing,
            onClick: async (event) => {
                try {
                    setIsDeleteProcessing(true);
                    await onDeleteClick(event, chat);
                } finally {
                    setIsDeleteProcessing(false);
                }
            },
        });
    }
    const showMenu = (showActions && actions.length > 0) || isDeleteProcessing;

    useEffect(() => {
        const label = labelRef.current;
        setHasOverflow(Boolean(label && label.scrollWidth > label.clientWidth));
    }, [chatLabel, pinned, showMenu]);

    useLayoutEffect(() => {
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
                ['is-delete-processing']: isDeleteProcessing,
            })}
            onClick={handleClick}
        >
            {showActivity && (
                <span className={b('activity-slot')}>
                    {!activity?.isGenerating && activity?.hasUnread && (
                        <Tooltip content={t('activity-unread')}>
                            <span
                                className={b('unread-dot')}
                                role="img"
                                aria-label={t('activity-unread')}
                            />
                        </Tooltip>
                    )}
                </span>
            )}
            {pinned && (
                <span role="img" aria-label={t('pinned')}>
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

            {showActivity && (
                <span className={b('activity-slot')}>
                    {activity?.isGenerating && (
                        <Tooltip content={t('activity-generating')}>
                            <span role="img" aria-label={t('activity-generating')}>
                                <Spin size="xs" />
                            </span>
                        </Tooltip>
                    )}
                </span>
            )}
            {showMenu ? (
                <ChatActionsMenu
                    actions={actions}
                    triggerRef={actionsTriggerRef}
                    tabIndex={actionTabIndex}
                    size={actionSize}
                    loading={isDeleteProcessing}
                />
            ) : null}
        </div>
    );
}
