import {type MouseEvent, type ReactElement, type RefObject, useRef, useState} from 'react';

import {Pin, PinSlash, TrashBin} from '@gravity-ui/icons';
import {
    Icon,
    type InputControlSize,
    Menu,
    type MenuItemProps,
    useMobile,
    useUniqId,
} from '@gravity-ui/uikit';
import {
    unstable_MenuTrigger as MenuTrigger,
    unstable_Menu as PopupMenu,
    unstable_MenuItem as PopupMenuItem,
} from '@gravity-ui/uikit/unstable';

import {block} from '../../../utils/cn';

import {HistoryActionSheet} from './HistoryActionSheet';
import {i18n} from './i18n';

const b = block('history');

type ChatAction = Pick<MenuItemProps, 'disabled' | 'theme'> & {
    id: string;
    iconStart: ReactElement;
    label: string;
    onClick: (event: MouseEvent<HTMLElement>) => void;
};

export function useChatActions({
    pinned,
    pinningDisabled,
    disabled,
    onPin,
    onDelete,
}: {
    pinned?: boolean;
    pinningDisabled?: boolean;
    disabled?: boolean;
    onPin?: () => void;
    onDelete?: (event: MouseEvent<HTMLElement>) => void;
}) {
    const actions: ChatAction[] = [];
    if (onPin) {
        actions.push({
            id: 'pin',
            label: i18n(pinned ? 'action-unpin' : 'action-pin'),
            iconStart: <Icon data={pinned ? PinSlash : Pin} />,
            disabled: pinningDisabled || disabled,
            onClick: onPin,
        });
    }
    if (onDelete) {
        actions.push({
            id: 'delete',
            label: i18n('action-delete'),
            iconStart: <Icon data={TrashBin} />,
            theme: 'danger',
            disabled,
            onClick: onDelete,
        });
    }
    return actions;
}

export function renderChatActions(
    actions: ChatAction[],
    beforeAction?: (event: MouseEvent<HTMLElement>) => boolean,
) {
    return actions.map(({id, label, onClick, ...itemProps}) => (
        <Menu.Item
            {...itemProps}
            key={id}
            extraProps={{'aria-disabled': itemProps.disabled}}
            onClick={(event) => {
                event.stopPropagation();
                if (beforeAction?.(event) !== false) {
                    onClick(event);
                }
            }}
        >
            {label}
        </Menu.Item>
    ));
}

export interface MobileChatActions {
    open: boolean;
    loading: boolean;
    onOpen: (trigger: HTMLButtonElement, keyboard: boolean) => void;
}

interface ChatActionsMenuProps {
    actions: ChatAction[];
    triggerRef: RefObject<HTMLButtonElement>;
    size: InputControlSize;
    loading: boolean;
    mobileActions?: MobileChatActions;
}

export function ChatActionsMenu({
    actions,
    triggerRef,
    size,
    loading,
    mobileActions,
}: ChatActionsMenuProps) {
    const isMobile = useMobile();
    const sheetId = useUniqId();
    const [sheetOpen, setSheetOpen] = useState(false);
    const sheetOpenRef = useRef(false);
    const [keyboard, setKeyboard] = useState(false);
    const title = i18n('chat-actions');

    const changeSheetOpen = (open: boolean) => {
        sheetOpenRef.current = open;
        setSheetOpen(open);
    };

    const trigger = (
        <MenuTrigger
            role="button"
            ref={triggerRef}
            view="flat"
            size={size}
            loading={loading}
            className={b('actions-trigger')}
            aria-label={title}
            {...(isMobile
                ? {'aria-haspopup': 'dialog', 'aria-expanded': mobileActions?.open ?? sheetOpen}
                : {})}
            onClick={(event) => {
                event.stopPropagation();
                if (isMobile) {
                    if (mobileActions) {
                        mobileActions.onOpen(event.currentTarget, event.detail === 0);
                    } else {
                        setKeyboard(event.detail === 0);
                        changeSheetOpen(true);
                    }
                }
            }}
            onKeyDown={(event) => {
                if (event.key === ' ' || event.key === 'Enter') {
                    event.stopPropagation();
                }
            }}
        />
    );

    if (isMobile && mobileActions) {
        return trigger;
    }

    if (!isMobile) {
        return (
            <PopupMenu trigger={trigger} placement="bottom-end">
                {actions.map(({id, iconStart, label, onClick, ...props}) => (
                    <PopupMenuItem
                        {...props}
                        key={id}
                        icon={iconStart}
                        onClick={(event) => {
                            event.stopPropagation();
                            if (event.detail === 0) {
                                triggerRef.current?.focus({preventScroll: true});
                            }
                            onClick(event);
                        }}
                    >
                        {label}
                    </PopupMenuItem>
                ))}
            </PopupMenu>
        );
    }

    const menuActions = sheetOpen
        ? actions
        : actions.map((action) => ({...action, disabled: true}));
    const menu = (
        <Menu aria-label={title} size={size}>
            {renderChatActions(menuActions, () => {
                if (!sheetOpenRef.current) {
                    return false;
                }
                changeSheetOpen(false);
                return true;
            })}
        </Menu>
    );

    return (
        <>
            {trigger}
            <HistoryActionSheet
                id={sheetId}
                title={title}
                open={sheetOpen}
                onOpenChange={changeSheetOpen}
                menu
                keyboard={keyboard}
                returnFocus={() => triggerRef.current}
                contentClassName={b('actions-sheet-content')}
            >
                {menu}
            </HistoryActionSheet>
        </>
    );
}
