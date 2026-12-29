import React from 'react';

import {Xmark} from '@gravity-ui/icons';
import {
    Button,
    Icon,
    Popup,
    type PopupProps,
    Sheet,
    Text,
    useMobile,
    useUniqId,
} from '@gravity-ui/uikit';

import {useSheetKeyboardFit} from '../../../hooks/useSheetKeyboardFit';
import {block} from '../../../utils/cn';

import {HistoryList, type HistoryListProps} from './HistoryList';
import {i18n} from './i18n';
import {HistorySheetContext} from './useHistoryMobileActions';
import {HistoryRenameContext, useHistoryRename} from './useHistoryRename';

import './History.scss';

const b = block('history');

/**
 * Props for the History component
 */
export interface HistoryProps
    extends Omit<HistoryListProps, 'onChatClick' | 'inline' | 'quickAccess'> {
    /** Render the history as a persistent desktop panel. */
    inline?: boolean;
    /** Optional primary action above the desktop panel's search field. */
    sidebarAction?: React.ReactNode;
    /** Called when the desktop panel's close button is pressed. */
    onSidebarClose?: () => void;
    /** Control popup open state */
    open?: boolean;
    /** Callback when popup open state changes */
    onOpenChange?: (open: boolean) => void;
    /** Anchor element for the popup */
    anchorElement: HTMLElement | null;
    /** Show the mobile sheet title (default: `true`); it stays in `aria-label` either way */
    showSheetTitle?: boolean;
    /**
     * Keep the keyboard focus inside the desktop popup while it is open (default: `true`).
     *
     * The popup is rendered in a portal, so without focus management `Tab` from the trigger
     * button walks through the rest of the page instead of entering the popup, and the chat
     * list cannot be reached from the keyboard at all.
     */
    modal?: boolean;
    /** The element to focus when the desktop popup opens (default: the popup itself) */
    initialFocus?: PopupProps['initialFocus'];
}

/**
 * History component - wraps HistoryList in a Popup, and in a bottom Sheet in mobile mode
 *
 * @param props - Component props
 * @returns React component
 */
export function History(props: HistoryProps) {
    const {
        inline = false,
        sidebarAction,
        onSidebarClose,
        open = false,
        onOpenChange,
        anchorElement,
        showSheetTitle = true,
        modal = true,
        initialFocus,
        ...listProps
    } = props;
    const isMobile = useMobile();
    const sheetId = useUniqId();
    const restoreFocusOnClose = React.useRef(false);
    const [actionSheetMounted, setActionSheetMounted] = React.useState(false);
    const {isKeyboardOpen} = useSheetKeyboardFit(isMobile && open, `.${b('sheet')}`);
    const historySheet = React.useMemo(
        () => ({open, setActionSheetMounted, isKeyboardOpen}),
        [open, isKeyboardOpen],
    );

    // `Popup` runs its props through uikit's `filterDOMProps` without the `labelable` option, so an
    // `aria-label` passed to it never reaches the floating element. Set it on the element instead.
    const labelPopup = React.useCallback((node: HTMLDivElement | null) => {
        node?.setAttribute('aria-label', i18n('sheet-title'));
    }, []);

    const handleChatClick = () => {
        onOpenChange?.(false);
    };

    const renameEditor = useHistoryRename(listProps.rename, listProps.chats, anchorElement);
    const list = (
        <HistoryList
            {...listProps}
            messageSearch={open || (inline && !isMobile) ? listProps.messageSearch : undefined}
            inline={inline && !isMobile}
            quickAccess={inline && !isMobile}
            preserveOrder={listProps.preserveOrder ?? (open && Boolean(listProps.activityStore))}
            onChatClick={inline && !isMobile ? undefined : handleChatClick}
        />
    );

    let surface: React.ReactNode;
    if (isMobile) {
        surface = (
            <Sheet
                id={sheetId}
                title={i18n('sheet-title')}
                // Keep history mounted until UIKit removes the upper sheet's navigation entry.
                visible={open || actionSheetMounted}
                onOpenChange={onOpenChange}
                onClose={() => {
                    if (open) {
                        onOpenChange?.(false);
                    }
                }}
                className={b('sheet')}
                contentClassName={b('sheet-content', {
                    'without-title': !showSheetTitle,
                    'keyboard-open': isKeyboardOpen,
                })}
                qa="history-sheet"
                allowHideOnContentScroll
            >
                <HistorySheetContext.Provider value={historySheet}>
                    {list}
                </HistorySheetContext.Provider>
            </Sheet>
        );
    } else if (inline) {
        surface = (
            <aside className={b('sidebar')} aria-label={i18n('sheet-title')}>
                <div className={b('sidebar-header')}>
                    <Text as="h2" variant="subheader-2" className={b('heading')}>
                        {i18n('sheet-title')}
                    </Text>
                    {onSidebarClose && (
                        <Button
                            view="flat"
                            size="m"
                            aria-label={i18n('close-sidebar')}
                            onClick={onSidebarClose}
                        >
                            <Icon data={Xmark} size={16} />
                        </Button>
                    )}
                </div>
                {sidebarAction && <div className={b('sidebar-action')}>{sidebarAction}</div>}
                {list}
            </aside>
        );
    } else {
        surface = (
            <Popup
                anchorElement={anchorElement}
                placement="bottom-end"
                open={open}
                onOpenChange={(nextOpen, _event, reason) => {
                    restoreFocusOnClose.current = !nextOpen && reason === 'escape-key';
                    onOpenChange?.(nextOpen);
                }}
                onTransitionOutComplete={() => {
                    if (restoreFocusOnClose.current && anchorElement) {
                        const {activeElement, body} = anchorElement.ownerDocument;
                        if (activeElement === body) {
                            anchorElement.focus({preventScroll: true});
                        }
                    }
                    restoreFocusOnClose.current = false;
                }}
                modal={modal}
                disableOutsideClick={renameEditor.active}
                disableEscapeKeyDown={renameEditor.active}
                disableFocusOut={renameEditor.active}
                initialFocus={initialFocus}
                floatingRef={labelPopup}
            >
                {list}
            </Popup>
        );
    }

    return (
        <HistoryRenameContext.Provider value={renameEditor.open}>
            {surface}
            {renameEditor.dialog}
        </HistoryRenameContext.Provider>
    );
}
