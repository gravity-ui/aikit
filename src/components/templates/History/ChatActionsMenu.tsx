import {type MouseEvent, type ReactElement, type RefObject, useRef, useState} from 'react';

import {Ellipsis, Pin, PinSlash, TrashBin} from '@gravity-ui/icons';
import {
    Button,
    Icon,
    type InputControlSize,
    Menu,
    type MenuItemProps,
    Popup,
    useMobile,
    useUniqId,
} from '@gravity-ui/uikit';

import {block} from '../../../utils/cn';

import {HistoryActionSheet, navigateChatActions} from './HistoryActionSheet';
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
    const [localOpen, setLocalOpen] = useState(false);
    const localOpenRef = useRef(false);
    const [keyboard, setKeyboard] = useState(false);
    const title = i18n('chat-actions');

    const changeLocalOpen = (open: boolean) => {
        localOpenRef.current = open;
        setLocalOpen(open);
    };

    const focusLastItem = useRef(false);
    const menuRef = useRef<HTMLUListElement>(null);
    const trigger = (
        <Button
            role="button"
            ref={triggerRef}
            view="flat"
            size={size}
            loading={loading}
            className={b('actions-trigger')}
            aria-label={title}
            aria-haspopup={isMobile ? 'dialog' : 'menu'}
            aria-expanded={mobileActions?.open ?? localOpen}
            onClick={(event) => {
                event.stopPropagation();
                if (isMobile && mobileActions) {
                    mobileActions.onOpen(event.currentTarget, event.detail === 0);
                } else {
                    focusLastItem.current = false;
                    setKeyboard(event.detail === 0);
                    changeLocalOpen(!localOpen);
                }
            }}
            onKeyDown={(event) => {
                if (!isMobile && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
                    event.preventDefault();
                    event.stopPropagation();
                    focusLastItem.current = event.key === 'ArrowUp';
                    setKeyboard(true);
                    changeLocalOpen(true);
                } else if (event.key === ' ' || event.key === 'Enter') {
                    event.stopPropagation();
                }
            }}
        >
            <Icon data={Ellipsis} />
        </Button>
    );

    if (isMobile && mobileActions) {
        return trigger;
    }

    if (!isMobile) {
        return (
            <>
                {trigger}
                <Popup
                    open={localOpen}
                    anchorElement={triggerRef.current}
                    placement="bottom-end"
                    onOpenChange={(nextOpen, _event, reason) => {
                        changeLocalOpen(nextOpen);
                        if (!nextOpen && reason === 'escape-key') {
                            triggerRef.current?.focus({preventScroll: true});
                        }
                    }}
                    onTransitionIn={() => {
                        if (keyboard) {
                            const items = menuRef.current?.querySelectorAll<HTMLElement>(
                                '[role="menuitem"][tabindex="0"]',
                            );
                            const first = focusLastItem.current && items ? items.length - 1 : 0;
                            items?.[first]?.focus({preventScroll: true});
                        }
                    }}
                >
                    <div onKeyDown={navigateChatActions}>
                        <Menu ref={menuRef} size="m" aria-label={title}>
                            {renderChatActions(actions, (event) => {
                                if (!localOpenRef.current) {
                                    return false;
                                }
                                changeLocalOpen(false);
                                if (event.type === 'keydown' || event.detail === 0) {
                                    triggerRef.current?.focus({preventScroll: true});
                                }
                                return true;
                            })}
                        </Menu>
                    </div>
                </Popup>
            </>
        );
    }

    const menuActions = localOpen
        ? actions
        : actions.map((action) => ({...action, disabled: true}));
    const menu = (
        <Menu aria-label={title} size={size}>
            {renderChatActions(menuActions, () => {
                if (!localOpenRef.current) {
                    return false;
                }
                changeLocalOpen(false);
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
                open={localOpen}
                onOpenChange={changeLocalOpen}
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
