import {useEffect, useMemo, useState} from 'react';

import type {ChatType} from '../../../types';

export interface HistoryMessageMatch {
    chat: ChatType;
    messageId: string;
    /** Plain message text or a server-provided excerpt. */
    text: string;
}

export interface HistorySearchPage {
    items: readonly HistoryMessageMatch[];
    nextCursor?: string;
}

export interface HistorySearchRequest {
    query: string;
    cursor?: string;
    signal: AbortSignal;
}

export type HistoryMessageSearch = {
    /** Change this when the account or workspace changes. */
    scope?: string;
    debounceMs?: number;
} & (
    | {messages: readonly HistoryMessageMatch[]; pageSize?: number}
    | {search: (request: HistorySearchRequest) => Promise<HistorySearchPage>}
);

export function matchKey(match: HistoryMessageMatch) {
    return JSON.stringify([match.chat.id, match.messageId]);
}

export function findMessageMatch(text: string, lowerQuery: string) {
    const lowerText = text.toLowerCase();
    const index = lowerText.indexOf(lowerQuery);
    if (index < 0 || !lowerQuery) {
        return undefined;
    }
    const end = index + lowerQuery.length;
    if (lowerText.length === text.length) {
        return {start: index, end};
    }

    // Lowercasing can expand a character (e.g. İ). Map both edges to whole original characters.
    let start = 0;
    let originalOffset = 0;
    let lowerOffset = 0;
    for (const character of text) {
        if (lowerOffset <= index) {
            start = originalOffset;
        }
        originalOffset += character.length;
        lowerOffset += character.toLowerCase().length;
        if (lowerOffset >= end) {
            return {start, end: originalOffset};
        }
    }
    return undefined;
}

function localPage(
    messages: readonly HistoryMessageMatch[],
    size: number,
    query: string,
    cursor?: string,
) {
    const items: HistoryMessageMatch[] = [];
    const needle = query.toLowerCase();
    for (let index = Number(cursor ?? 0); index < messages.length; index++) {
        const message = messages[index];
        if (findMessageMatch(message.text, needle)) {
            if (items.length >= size) {
                return {items, nextCursor: String(index)};
            }
            items.push(message);
        }
    }
    return {items};
}

const empty: HistorySearchPage = {items: []};

export function useMessageSearch(config: HistoryMessageSearch | undefined, filter: string) {
    const query = filter.trim();
    const messages = config && 'messages' in config ? config.messages : undefined;
    const size = config && 'messages' in config ? config.pageSize : undefined;
    const search = config && 'search' in config ? config.search : undefined;
    const scope = config?.scope;
    const delay = config?.debounceMs ?? 250;
    const source = useMemo(() => {
        if (!query || (!messages && !search)) {
            return undefined;
        }
        return {query, messages, search, scope, delay, size};
    }, [query, messages, search, scope, delay, size]);

    const [request, setRequest] = useState<{source: typeof source; page: HistorySearchPage}>();
    const [result, setResult] = useState<{
        request: typeof request;
        page: HistorySearchPage;
        error: boolean;
    }>();

    if (source !== request?.source) {
        setRequest(source ? {source, page: empty} : undefined);
        setResult(undefined);
    }

    useEffect(() => {
        if (!source || !request) {
            return undefined;
        }
        const controller = new AbortController();
        const {signal} = controller;
        const {page} = request;
        const cursor = page.nextCursor;
        const timer = setTimeout(
            async () => {
                try {
                    const response: HistorySearchPage = source.search
                        ? await source.search({query: source.query, cursor, signal})
                        : localPage(
                              source.messages ?? [],
                              Math.max(1, source.size ?? 20),
                              source.query,
                              cursor,
                          );
                    if (signal.aborted) {
                        return;
                    }
                    const unique = new Map(page.items.map((item) => [matchKey(item), item]));
                    for (const item of response.items) {
                        unique.set(matchKey(item), item);
                    }
                    setResult({
                        request,
                        page: {
                            items: Array.from(unique.values()),
                            nextCursor:
                                response.nextCursor === cursor ? undefined : response.nextCursor,
                        },
                        error: false,
                    });
                } catch {
                    if (!signal.aborted) {
                        setResult({request, page, error: true});
                    }
                }
            },
            cursor === undefined ? source.delay : 0,
        );
        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [request, source]);

    if (!source || !request) {
        return undefined;
    }
    const settled = result?.request === request ? result : undefined;
    const page = settled?.page ?? request.page;
    return {
        query,
        items: page.items,
        loading: !settled,
        error: settled?.error,
        more: page.nextCursor !== undefined,
        load: () => setRequest({source, page}),
    };
}
