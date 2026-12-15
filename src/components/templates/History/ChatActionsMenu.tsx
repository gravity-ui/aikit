import {type MouseEvent, type MouseEventHandler, type RefObject, useRef, useState} from 'react';

import {Pencil, Pin, PinSlash, TrashBin} from '@gravity-ui/icons';
import {
    Icon,
    type InputControlSize,
    Menu,
    MenuItem,
    type MenuItemButtonProps,
    MenuTrigger,
    useMobile,
    useUniqId,
} from '@gravity-ui/uikit';

import {block} from '../../../utils/cn';

import {HistoryActionSheet} from './HistoryActionSheet';
import {i18n} from './i18n';

const b = block('history');

type ChatAction = Pick<MenuItemButtonProps, 'icon' | 'disabled' | 'theme'> & {
    id: string;
    label: string;
    onClick: MouseEventHandler<HTMLButtonElement>;
};

export function useChatActions({
    pinned,
    pinningDisabled,
    disabled,
    onPin,
    onRename,
    onDelete,
}: {
    pinned?: boolean;
    pinningDisabled?: boolean;
    disabled?: boolean;
    onPin?: () => void;
    onRename?: MouseEventHandler<HTMLButtonElement>;
    onDelete?: MouseEventHandler<HTMLButtonElement>;
}) {
    const {t} = i18n.useTranslation();
    const actions: ChatAction[] = [];
    if (onPin) {
        actions.push({
            id: 'pin',
            label: t(pinned ? 'action-unpin' : 'action-pin'),
            icon: <Icon data={pinned ? PinSlash : Pin} />,
            disabled: pinningDisabled || disabled,
            onClick: onPin,
        });
    }
    if (onRename) {
        actions.push({
            id: 'rename',
            label: t('action-rename'),
            icon: <Icon data={Pencil} />,
            disabled,
            onClick: onRename,
        });
    }
    if (onDelete) {
        actions.push({
            id: 'delete',
            label: t('action-delete'),
            icon: <Icon data={TrashBin} />,
            theme: 'danger',
            disabled,
            onClick: onDelete,
        });
    }
    return actions;
}

export function renderChatActions(
    actions: ChatAction[],
    beforeAction?: (event: MouseEvent<HTMLButtonElement>) => boolean,
) {
    return actions.map(({id, label, onClick, ...itemProps}) => (
        <MenuItem
            {...itemProps}
            key={id}
            onClick={(event) => {
                event.stopPropagation();
                if (beforeAction?.(event) !== false) {
                    onClick(event);
                }
            }}
        >
            {label}
        </MenuItem>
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
    tabIndex?: 0 | -1;
    size: InputControlSize;
    loading: boolean;
    mobileActions?: MobileChatActions;
}

export function ChatActionsMenu({
    actions,
    triggerRef,
    tabIndex,
    size,
    loading,
    mobileActions,
}: ChatActionsMenuProps) {
    const {t} = i18n.useTranslation();
    const isMobile = useMobile();
    const sheetId = useUniqId();
    const [sheetOpen, setSheetOpen] = useState(false);
    const sheetOpenRef = useRef(false);
    const [keyboard, setKeyboard] = useState(false);
    const title = t('chat-actions');

    const changeSheetOpen = (open: boolean) => {
        sheetOpenRef.current = open;
        setSheetOpen(open);
    };

    const trigger = (
        <MenuTrigger
            ref={triggerRef}
            // Floating UI assigns the menuitem role inside another popup.
            role="button"
            tabIndex={tabIndex}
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

    const menuActions =
        isMobile && !sheetOpen ? actions.map((action) => ({...action, disabled: true})) : actions;
    const menu = (
        <Menu
            aria-label={title}
            inline={isMobile}
            placement="bottom-end"
            size={isMobile ? size : 'm'}
            trigger={isMobile ? undefined : trigger}
        >
            {renderChatActions(menuActions, (event) => {
                if (isMobile) {
                    if (!sheetOpenRef.current) {
                        return false;
                    }
                    changeSheetOpen(false);
                } else if (event.detail === 0) {
                    triggerRef.current?.focus({preventScroll: true});
                }
                return true;
            })}
        </Menu>
    );

    if (!isMobile) {
        return menu;
    }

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
