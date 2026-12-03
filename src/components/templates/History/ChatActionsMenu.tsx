import {type MouseEventHandler, type RefObject, useState} from 'react';

import {Pin, PinSlash, TrashBin} from '@gravity-ui/icons';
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
    deleting,
    onPin,
    onDelete,
}: {
    pinned?: boolean;
    pinningDisabled?: boolean;
    deleting?: boolean;
    onPin?: () => void;
    onDelete?: MouseEventHandler<HTMLButtonElement>;
}) {
    const {t} = i18n.useTranslation();
    const actions: ChatAction[] = [];
    if (onPin) {
        actions.push({
            id: 'pin',
            label: t(pinned ? 'action-unpin' : 'action-pin'),
            icon: <Icon data={pinned ? PinSlash : Pin} />,
            disabled: pinningDisabled || deleting,
            onClick: onPin,
        });
    }
    if (onDelete) {
        actions.push({
            id: 'delete',
            label: t('action-delete'),
            icon: <Icon data={TrashBin} />,
            theme: 'danger',
            disabled: deleting,
            onClick: onDelete,
        });
    }
    return actions;
}

export function renderChatActions(
    actions: ChatAction[],
    beforeAction?: MouseEventHandler<HTMLButtonElement>,
) {
    return actions.map(({id, label, onClick, ...itemProps}) => (
        <MenuItem
            {...itemProps}
            key={id}
            onClick={(event) => {
                event.stopPropagation();
                beforeAction?.(event);
                onClick(event);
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
    const [keyboard, setKeyboard] = useState(false);
    const title = t('chat-actions');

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
                        setSheetOpen(true);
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

    const menu = (
        <Menu
            aria-label={title}
            inline={isMobile}
            placement="bottom-end"
            size={isMobile ? size : 'm'}
            trigger={isMobile ? undefined : trigger}
        >
            {renderChatActions(actions, (event) => {
                if (isMobile) {
                    setSheetOpen(false);
                } else if (event.detail === 0) {
                    triggerRef.current?.focus({preventScroll: true});
                }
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
                onOpenChange={setSheetOpen}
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
