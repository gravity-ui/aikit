import {createContext, useEffect, useState} from 'react';

import type {ChatRenameConfig, ChatType} from '../../../types';

import {RenameChatDialog} from './RenameChatDialog';

type OpenRename = (
    chat: ChatType,
    trigger: HTMLButtonElement | null,
    getFallback: () => HTMLElement | null,
) => void;

export const HistoryRenameContext = createContext<OpenRename | undefined>(undefined);

export function useHistoryRename(
    config: ChatRenameConfig | undefined,
    chats: readonly ChatType[],
    anchor?: HTMLElement | null,
) {
    const [target, setTarget] = useState<{
        chat: ChatType;
        scope?: string;
        trigger: HTMLButtonElement | null;
        getFallback: () => HTMLElement | null;
        wasInChatList: boolean;
    }>();

    const open: OpenRename | undefined = config
        ? (chat, trigger, getFallback) =>
              setTarget({
                  chat,
                  scope: config.scope,
                  trigger,
                  getFallback,
                  wasInChatList: chats.some((item) => item.id === chat.id),
              })
        : undefined;

    const active = Boolean(
        config &&
            target &&
            target.scope === config.scope &&
            (!target.wasInChatList || chats.some((chat) => chat.id === target.chat.id)),
    );
    useEffect(() => {
        if (target && !active) {
            setTarget(undefined);
        }
    }, [active, target]);

    const dialog = active && config && target && (
        <RenameChatDialog
            chatId={target.chat.id}
            name={target.chat.name}
            config={config}
            getReturnFocus={() => {
                if (target.trigger?.isConnected && !target.trigger.disabled) {
                    return target.trigger;
                }
                return target.getFallback() ?? anchor ?? null;
            }}
            onClose={() => setTarget((current) => (current === target ? undefined : current))}
        />
    );

    return {open, active, dialog};
}
