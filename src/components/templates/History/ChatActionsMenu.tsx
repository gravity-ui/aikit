import {type MouseEventHandler, type RefObject, useEffect, useRef, useState} from 'react';

import {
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

function focusSheetContent(content: HTMLDivElement | null) {
    const activeItem = content?.querySelector<HTMLButtonElement>('[role="menuitem"]:enabled');
    (activeItem ?? content)?.focus({preventScroll: true});
}

export type ChatAction = Pick<MenuItemButtonProps, 'icon' | 'disabled' | 'theme'> & {
    id: string;
    label: string;
    onClick: MouseEventHandler<HTMLButtonElement>;
};

interface ChatActionsMenuProps {
    actions: ChatAction[];
    triggerRef: RefObject<HTMLButtonElement>;
    tabIndex?: 0 | -1;
    size: InputControlSize;
    loading: boolean;
}

export function ChatActionsMenu({
    actions,
    triggerRef,
    tabIndex,
    size,
    loading,
}: ChatActionsMenuProps) {
    const {t} = i18n.useTranslation();
    const isMobile = useMobile();
    const sheetId = useUniqId();
    const [sheetOpen, setSheetOpen] = useState(false);
    const sheetContentRef = useRef<HTMLDivElement>(null);
    const title = t('chat-actions');

    useEffect(() => {
        const ownerDocument = triggerRef.current?.ownerDocument;
        if (!isMobile || !sheetOpen || !ownerDocument) {
            return undefined;
        }

        const handleTab = (event: KeyboardEvent) => {
            if (event.key !== 'Tab') {
                return;
            }

            // Arrow keys move between actions. Tab must not leave the modal sheet.
            event.preventDefault();
            const content = sheetContentRef.current;
            if (!content?.contains(ownerDocument.activeElement)) {
                focusSheetContent(content);
            }
        };

        ownerDocument.addEventListener('keydown', handleTab, true);
        return () => ownerDocument.removeEventListener('keydown', handleTab, true);
    }, [isMobile, sheetOpen, triggerRef]);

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
            {...(isMobile ? {'aria-haspopup': 'dialog', 'aria-expanded': sheetOpen} : {})}
            onClick={(event) => {
                event.stopPropagation();
                if (isMobile) {
                    setSheetOpen(true);
                }
            }}
            onKeyDown={(event) => {
                if (event.key === ' ' || event.key === 'Enter') {
                    event.stopPropagation();
                }
            }}
        />
    );

    const menu = (
        <Menu
            aria-label={title}
            inline={isMobile}
            placement="bottom-end"
            size={isMobile ? size : 'm'}
            trigger={isMobile ? undefined : trigger}
        >
            {actions.map(({id, label, onClick, ...itemProps}) => (
                <MenuItem
                    {...itemProps}
                    key={id}
                    onClick={(event) => {
                        event.stopPropagation();
                        if (isMobile) {
                            setSheetOpen(false);
                        }
                        if (isMobile || event.detail === 0) {
                            triggerRef.current?.focus({preventScroll: true});
                        }
                        onClick(event);
                    }}
                >
                    {label}
                </MenuItem>
            ))}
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
                onOpenChange={(open) => {
                    setSheetOpen(open);
                    if (!open) {
                        triggerRef.current?.focus({preventScroll: true});
                    }
                }}
                onTransitionIn={() => focusSheetContent(sheetContentRef.current)}
                contentClassName={b('actions-sheet-content')}
            >
                <div ref={sheetContentRef} tabIndex={-1}>
                    {menu}
                </div>
            </HistoryActionSheet>
        </>
    );
}
