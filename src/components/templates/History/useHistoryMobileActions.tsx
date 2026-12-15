import {createContext, useCallback, useContext, useRef, useState} from 'react';

import {Flex, type InputControlSize, Menu, Text, useUniqId} from '@gravity-ui/uikit';

import {useIsomorphicLayoutEffect} from '../../../hooks/useIsomorphicLayoutEffect';
import type {ChatRenameConfig, ChatType} from '../../../types';
import {block} from '../../../utils/cn';

import {type MobileChatActions, renderChatActions, useChatActions} from './ChatActionsMenu';
import {DeleteChatConfirmation} from './DeleteChatConfirmation';
import {HistoryActionSheet} from './HistoryActionSheet';
import {RenameChatForm} from './RenameChatDialog';
import {i18n} from './i18n';

const b = block('history');

export const HistorySheetContext = createContext<{
    open: boolean;
    isKeyboardOpen?: boolean;
    setActionSheetMounted?: (mounted: boolean) => void;
}>({open: true});

interface MobileActionSheetState {
    chatId: string;
    trigger: HTMLButtonElement;
    keyboard: boolean;
    open: boolean;
    view: 'actions' | 'confirm' | 'rename';
    renameScope?: string;
}

interface HistoryMobileActionsProps {
    enabled: boolean;
    confirmDelete: boolean;
    getChat: (id: string) => ChatType | undefined;
    size: InputControlSize;
    pinnedChatIds?: readonly string[];
    pinningDisabled?: boolean;
    onPinnedChange?: (chatId: string, pinned: boolean) => void;
    rename?: ChatRenameConfig;
    deleteChat?: (chat: ChatType) => Promise<void>;
    deletingChatIds: ReadonlySet<string>;
    getFocusFallback: (renaming: boolean) => HTMLElement | null;
}

export function useHistoryMobileActions({
    enabled,
    confirmDelete,
    getChat,
    size,
    pinnedChatIds,
    pinningDisabled,
    onPinnedChange,
    rename,
    deleteChat,
    deletingChatIds,
    getFocusFallback,
}: HistoryMobileActionsProps) {
    const sheetId = useUniqId();
    const {
        open: historyOpen,
        isKeyboardOpen,
        setActionSheetMounted,
    } = useContext(HistorySheetContext);
    const [sheet, setSheet] = useState<MobileActionSheetState | null>(null);
    const sheetRef = useRef<MobileActionSheetState | null>(null);
    const sheetMounted = useRef(false);
    const [savingName, setSavingName] = useState<MobileActionSheetState>();
    const chat = sheet && getChat(sheet.chatId);
    const showingActions = sheet?.view === 'actions';
    const renaming = sheet?.view === 'rename';
    const deleting = Boolean(sheet && deletingChatIds.has(sheet.chatId));
    const pinned = Boolean(chat && pinnedChatIds?.includes(chat.id));
    const pinChat = pinnedChatIds && onPinnedChange;
    const canRename = rename && rename.scope === sheet?.renameScope;
    const canShowView = renaming
        ? canRename
        : showingActions
          ? pinChat || rename || deleteChat
          : confirmDelete && deleteChat;
    const pending =
        deleting ||
        Boolean(renaming && (savingName === sheet || (chat && rename?.isSaving?.(chat.id))));
    const open = Boolean(sheet?.open && enabled && historyOpen && chat && canShowView);

    const updateSheet = useCallback((next: MobileActionSheetState | null) => {
        sheetRef.current = next;
        setSheet(next);
    }, []);

    const close = useCallback(() => {
        const current = sheetRef.current;
        if (current?.open) {
            updateSheet(sheetMounted.current ? {...current, open: false} : null);
        }
    }, [updateSheet]);

    const handleContentMountedChange = useCallback(
        (mounted: boolean) => {
            sheetMounted.current = mounted;
            setActionSheetMounted?.(mounted);
        },
        [setActionSheetMounted],
    );

    useIsomorphicLayoutEffect(() => {
        if (sheet?.open && (!open || !sheet.trigger.isConnected)) {
            close();
        }
    });

    // Ignore activations from the outgoing view before React commits the close.
    const isCurrentSheetOpen = () => open && sheetRef.current === sheet;
    const actions = useChatActions({
        pinned,
        pinningDisabled,
        disabled: !open || deleting,
        onPin:
            chat && pinChat
                ? () => {
                      if (isCurrentSheetOpen()) {
                          close();
                          pinChat(chat.id, !pinned);
                      }
                  }
                : undefined,
        onRename:
            chat && rename
                ? () => {
                      if (sheet && isCurrentSheetOpen()) {
                          updateSheet({...sheet, view: 'rename', renameScope: rename.scope});
                      }
                  }
                : undefined,
        onDelete:
            deleteChat &&
            (async (event) => {
                if (!sheet || !chat || !isCurrentSheetOpen()) {
                    return;
                }

                if (confirmDelete) {
                    updateSheet({
                        ...sheet,
                        view: 'confirm',
                        keyboard: event.type === 'keydown' || event.detail === 0,
                    });
                } else {
                    close();
                    await deleteChat(chat);
                }
            }),
    });

    const getRowActions = (chatId: string): MobileChatActions | undefined => {
        if (!enabled) {
            return undefined;
        }

        const ownsSheet = sheet?.chatId === chatId;
        return {
            open: ownsSheet && open,
            loading: ownsSheet && open && !showingActions,
            onOpen: (trigger, keyboard) => {
                if (historyOpen && !sheetRef.current) {
                    updateSheet({chatId, trigger, keyboard, open: true, view: 'actions'});
                }
            },
        };
    };

    // A single sheet keeps its navigation entry when actions become confirmation.
    const actionSheet = sheet && (
        <HistoryActionSheet
            id={sheetId}
            open={open}
            title={i18n(
                renaming ? 'action-rename' : showingActions ? 'chat-actions' : 'delete-sheet-title',
            )}
            className={renaming ? b('sheet') : undefined}
            contentClassName={b(showingActions ? 'actions-sheet-content' : 'delete-sheet-content', {
                'keyboard-open': renaming && isKeyboardOpen,
            })}
            qa={sheet.view === 'confirm' ? 'history-delete-sheet' : undefined}
            focusTextInput={renaming}
            menu={showingActions}
            keyboard={sheet.keyboard}
            disableEscapeKeyDown={pending}
            disableOutsideClick={pending}
            onContentMountedChange={handleContentMountedChange}
            onOpenChange={(nextOpen) => {
                if (!nextOpen && !pending) {
                    close();
                }
            }}
            returnFocus={() => {
                updateSheet(null);
                if (!historyOpen) {
                    return null;
                }
                return sheet.trigger.isConnected && !sheet.trigger.disabled
                    ? sheet.trigger
                    : getFocusFallback(renaming);
            }}
        >
            {showingActions ? (
                <Menu aria-label={i18n('chat-actions')} size={size}>
                    {renderChatActions(actions)}
                </Menu>
            ) : renaming ? (
                chat &&
                canRename && (
                    <Flex direction="column" gap={4}>
                        <Text as="div" variant="header-2">
                            {i18n('action-rename')}
                        </Text>
                        <RenameChatForm
                            chatId={chat.id}
                            name={chat.name}
                            config={rename}
                            size="xl"
                            onClose={() => {
                                if (sheetRef.current === sheet) {
                                    close();
                                }
                            }}
                            onPendingChange={(saving) => {
                                setSavingName((current) => {
                                    if (saving && sheetRef.current === sheet) {
                                        return sheet;
                                    }
                                    return current === sheet ? undefined : current;
                                });
                            }}
                        />
                    </Flex>
                )
            ) : (
                <DeleteChatConfirmation
                    disabled={!open}
                    isDeleting={deleting}
                    onCancel={close}
                    onConfirm={async () => {
                        if (!chat || !deleteChat || deleting || !isCurrentSheetOpen()) {
                            return;
                        }

                        await deleteChat(chat);
                        if (sheetRef.current === sheet) {
                            close();
                        }
                    }}
                />
            )}
        </HistoryActionSheet>
    );

    return {getRowActions, actionSheet};
}
