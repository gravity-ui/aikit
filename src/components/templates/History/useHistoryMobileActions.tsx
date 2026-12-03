import {type RefObject, useState} from 'react';

import {type InputControlSize, Menu, useUniqId} from '@gravity-ui/uikit';

import type {ChatType} from '../../../types';
import {block} from '../../../utils/cn';

import {type MobileChatActions, renderChatActions, useChatActions} from './ChatActionsMenu';
import {DeleteChatConfirmation} from './DeleteChatConfirmation';
import {HistoryActionSheet} from './HistoryActionSheet';
import {i18n} from './i18n';

const b = block('history');

interface MobileActionSheetState {
    chatId: string;
    trigger: HTMLButtonElement;
    keyboard: boolean;
    open: boolean;
    view: 'actions' | 'confirm' | 'deleting';
}

interface HistoryMobileActionsProps {
    enabled: boolean;
    showActions: boolean;
    chats: ChatType[];
    size: InputControlSize;
    pinnedChatIds?: readonly string[];
    pinningDisabled?: boolean;
    onPinnedChange?: (chatId: string, pinned: boolean) => void;
    deleteChat: (chat: ChatType) => Promise<void>;
    focusFallback: RefObject<HTMLDivElement>;
}

export function useHistoryMobileActions({
    enabled,
    showActions,
    chats,
    size,
    pinnedChatIds,
    pinningDisabled,
    onPinnedChange,
    deleteChat,
    focusFallback,
}: HistoryMobileActionsProps) {
    const {t} = i18n.useTranslation();
    const sheetId = useUniqId();
    const [sheet, setSheet] = useState<MobileActionSheetState | null>(null);
    const chat = sheet && chats.find(({id}) => id === sheet.chatId);
    const showingActions = sheet?.view === 'actions';
    const deleting = sheet?.view === 'deleting';
    const pinned = Boolean(chat && pinnedChatIds?.includes(chat.id));

    const close = () => setSheet((state) => (state ? {...state, open: false} : null));
    const actions = useChatActions({
        pinned,
        pinningDisabled,
        onPin:
            chat && pinnedChatIds && onPinnedChange
                ? () => {
                      close();
                      onPinnedChange(chat.id, !pinned);
                  }
                : undefined,
        onDelete: (event) => {
            setSheet((state) =>
                state ? {...state, view: 'confirm', keyboard: event.detail === 0} : null,
            );
        },
    });

    const getRowActions = (chatId: string): MobileChatActions | undefined => {
        if (!enabled) {
            return undefined;
        }

        const ownsSheet = sheet?.chatId === chatId;
        return {
            open: ownsSheet && sheet.open,
            loading: ownsSheet && sheet.open && !showingActions,
            onOpen: (trigger, keyboard) =>
                setSheet({chatId, trigger, keyboard, open: true, view: 'actions'}),
        };
    };

    // A single sheet keeps its navigation entry when actions become confirmation.
    const actionSheet = sheet && (
        <HistoryActionSheet
            id={sheetId}
            open={sheet.open && enabled && showActions && (Boolean(chat) || deleting)}
            title={t(showingActions ? 'chat-actions' : 'delete-sheet-title')}
            contentClassName={b(showingActions ? 'actions-sheet-content' : 'delete-sheet-content')}
            qa={showingActions ? undefined : 'history-delete-sheet'}
            menu={showingActions}
            keyboard={sheet.keyboard}
            disableEscapeKeyDown={deleting}
            disableOutsideClick={deleting}
            onOpenChange={(open) => {
                if (!open && !deleting) {
                    close();
                }
            }}
            returnFocus={() => {
                setSheet(null);
                return sheet.trigger.isConnected && !sheet.trigger.disabled
                    ? sheet.trigger
                    : focusFallback.current;
            }}
        >
            {showingActions ? (
                <Menu aria-label={t('chat-actions')} inline size={size}>
                    {renderChatActions(actions)}
                </Menu>
            ) : (
                <DeleteChatConfirmation
                    isDeleting={deleting}
                    onCancel={close}
                    onConfirm={async () => {
                        if (chat) {
                            setSheet({...sheet, view: 'deleting'});
                            await deleteChat(chat);
                            setSheet((state) =>
                                state?.trigger === sheet.trigger && state.view === 'deleting'
                                    ? {...state, open: false}
                                    : state,
                            );
                        }
                    }}
                />
            )}
        </HistoryActionSheet>
    );

    return {getRowActions, actionSheet};
}
