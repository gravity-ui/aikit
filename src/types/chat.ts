// Base chat type
export type ChatType = {
    id: string;
    name: string;
    createTime: string | null;
    lastMessage?: string;
    metadata?: Record<string, unknown>;
};

export type ChatStatus = 'submitted' | 'streaming' | 'streaming_loading' | 'ready' | 'error';

/**
 * List item type for chat history that can be either a chat or a date header
 */
export type ListItemChatData =
    | (ChatType & {
          type: 'chat';
      })
    | {
          type: 'date-header';
          date: string;
      };

/** Enables manual renaming and supplies application-owned persistence. */
export interface ChatRenameConfig {
    /** Custom names keyed by chat ID. Applications can also update ChatType.name directly. */
    names?: ReadonlyMap<string, string>;
    /** Change this when switching the account or storage namespace. */
    scope?: string;
    /** Optional application-owned saving state, in addition to the handler promise. */
    isSaving?: (chatId: string) => boolean;
    /** Return a user-facing error to reject a name without saving it. */
    validateName?: (name: string, chatId: string) => string | undefined;
    /** Return a user-facing validation error, or resolve without a value on success. */
    onRename: (
        chatId: string,
        name: string,
    ) => void | {error: string} | Promise<void | {error: string}>;
}
