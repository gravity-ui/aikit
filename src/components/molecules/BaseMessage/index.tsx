import React, {memo} from 'react';

import {
    ArrowRotateLeft,
    Copy as CopyIcon,
    Pencil,
    ThumbsDown,
    ThumbsDownFill,
    ThumbsUp,
    ThumbsUpFill,
    TrashBin,
} from '@gravity-ui/icons';
import {Icon} from '@gravity-ui/uikit';

import type {BaseMessageProps, UserRating} from '../../../types/messages';
import {BaseMessageActionType} from '../../../types/messages';
import {isActionConfig} from '../../../utils/actionUtils';
import {block} from '../../../utils/cn';
import {ActionButton} from '../../atoms/ActionButton';
import {ChatDate} from '../../atoms/ChatDate';
import {ButtonGroup} from '../ButtonGroup';

import {i18n} from './i18n';

import './BaseMessage.scss';

const b = block('base-message');

const BaseMessageComponent = (props: BaseMessageProps) => {
    const {t} = i18n.useTranslation();
    const {
        className,
        qa,
        'data-message-id': messageId,
        showActionsOnHover,
        actions,
        extraInfo,
        children,
        role: variant,
        showTimestamp,
        timestamp = '',
        userRating,
        onActionPopup,
    } = props;

    // Get tooltip text for action
    const getTooltipText = (actionType?: string): string => {
        const knownTypes: string[] = Object.values(BaseMessageActionType);
        if (!actionType || !knownTypes.includes(actionType)) {
            return '';
        }
        try {
            return t(`action-tooltip-${actionType}` as Parameters<typeof i18n>[0]);
        } catch {
            return '';
        }
    };
    const hasActions = actions && actions.length > 0;
    const showFooter = hasActions || Boolean(extraInfo);

    return (
        <div
            className={b({variant, 'btn-hover': showActionsOnHover}, className)}
            data-qa={qa}
            data-message-id={messageId}
        >
            {children}
            {showFooter && (
                <div className={b('actions', {reverse: variant !== 'user'})}>
                    {showTimestamp ? <ChatDate date={timestamp} format="HH:mm" showTime /> : null}
                    {hasActions && (
                        <ButtonGroup>
                            {actions?.map((action, index) => {
                                if (!isActionConfig(action)) {
                                    return <React.Fragment key={index}>{action}</React.Fragment>;
                                }

                                const tooltipText = getTooltipText(action.actionType);

                                const defaultIcon = getDefaultIcon(action.actionType, userRating);

                                // Determine tooltip title
                                let tooltipTitle: string | undefined;
                                if (action.label) {
                                    tooltipTitle = action.label;
                                } else if (tooltipText && action.actionType !== 'custom') {
                                    tooltipTitle = tooltipText;
                                }

                                // Exclude custom props that shouldn't be passed to DOM
                                const {
                                    actionType: _actionType,
                                    popup: _popup,
                                    icon: _icon,
                                    label: _label,
                                    children: actionChildren,
                                    onClick: actionOnClick,
                                    ...buttonProps
                                } = action;

                                // Determine button content; children takes precedence over icon
                                let buttonContent: React.ReactNode;
                                if (actionChildren) {
                                    buttonContent = actionChildren;
                                } else if (action.icon) {
                                    buttonContent = action.icon;
                                } else if (defaultIcon) {
                                    buttonContent = <Icon size={16} data={defaultIcon} />;
                                } else if (action.label) {
                                    buttonContent = action.label;
                                } else {
                                    buttonContent = action.actionType;
                                }

                                return (
                                    <ActionButton
                                        key={action.actionType || index}
                                        {...buttonProps}
                                        aria-label={
                                            buttonProps['aria-label'] ??
                                            (!actionChildren && (action.icon || defaultIcon)
                                                ? tooltipTitle
                                                : undefined)
                                        }
                                        tooltipTitle={tooltipTitle}
                                        view={action.view || 'flat-secondary'}
                                        onClick={(e) => {
                                            onActionPopup?.(action, e.currentTarget);
                                            actionOnClick?.(e);
                                        }}
                                    >
                                        {buttonContent}
                                    </ActionButton>
                                );
                            })}
                        </ButtonGroup>
                    )}
                    {extraInfo}
                </div>
            )}
        </div>
    );
};

export const BaseMessage = memo(BaseMessageComponent);
BaseMessage.displayName = 'BaseMessage';

function getDefaultIcon(actionType?: string, userRating?: UserRating) {
    switch (actionType) {
        case BaseMessageActionType.Copy:
            return CopyIcon;
        case BaseMessageActionType.Edit:
            return Pencil;
        case BaseMessageActionType.Retry:
            return ArrowRotateLeft;
        case BaseMessageActionType.Delete:
            return TrashBin;
        case BaseMessageActionType.Like:
            return userRating === 'like' ? ThumbsUpFill : ThumbsUp;
        case BaseMessageActionType.Dislike:
            return userRating === 'dislike' ? ThumbsDownFill : ThumbsDown;
        default:
            return undefined;
    }
}
