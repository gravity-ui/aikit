import {type RefObject, useCallback, useEffect, useLayoutEffect, useRef} from 'react';

import {observeScrollContent} from '../utils/observeScrollContent';

import {useChatViewActivity} from './ChatViewActivity';

interface MessageAnchor {
    id: string;
    offset: number;
}

const messageSelector = '[data-message-id]';

function getVisibleMessageAnchor(container: HTMLElement): MessageAnchor | undefined {
    const viewport = container.getBoundingClientRect();
    const rows = container.querySelectorAll<HTMLElement>(messageSelector);

    // In a normal-flow message list the rows' bottom edges are ordered.
    let start = 0;
    let end = rows.length;
    while (start < end) {
        const middle = Math.floor((start + end) / 2);
        if (rows[middle].getBoundingClientRect().bottom <= viewport.top) {
            start = middle + 1;
        } else {
            end = middle;
        }
    }

    const row = rows[start];
    const id = row?.dataset.messageId;
    if (id === undefined) {
        return undefined;
    }

    const top = row.getBoundingClientRect().top;
    if (top >= viewport.bottom) {
        return undefined;
    }

    const scale = container.offsetHeight ? viewport.height / container.offsetHeight : 1;
    return {id, offset: (top - viewport.top) / (scale || 1)};
}

function restoreMessageAnchor(container: HTMLElement, anchor: MessageAnchor) {
    const row = container.querySelector<HTMLElement>(
        '[data-message-id="' + CSS.escape(anchor.id) + '"]',
    );
    if (!row) {
        return;
    }
    const viewport = container.getBoundingClientRect();
    const scale = container.offsetHeight ? viewport.height / container.offsetHeight : 1;
    const offset = (row.getBoundingClientRect().top - viewport.top) / (scale || 1);
    container.scrollTo({top: container.scrollTop + offset - anchor.offset, behavior: 'instant'});
}

/**
 * Preserves the reading position when older messages are prepended.
 * @param containerRef - Scroll viewport
 * @param messagesCount - Current number of messages
 * @param messages - Ordered messages for prepend detection and anchoring to data-message-id rows
 */
export function useScrollPreservation<T extends HTMLElement>(
    containerRef: RefObject<T>,
    messagesCount: number,
    messages?: readonly {id?: string}[],
) {
    const {active} = useChatViewActivity();
    const wasActive = useRef(active);
    const prevMessagesCount = useRef(messagesCount);
    const prevFirstMessage = useRef(messages?.[0]);
    const anchorRef = useRef<MessageAnchor>();
    const bottomGapRef = useRef<number | null>(null);
    const trackMessages = messages !== undefined;

    const capturePosition = useCallback(
        (container: HTMLElement) => {
            if (trackMessages) {
                anchorRef.current = getVisibleMessageAnchor(container);
            } else {
                bottomGapRef.current = container.scrollHeight - container.scrollTop;
            }
        },
        [trackMessages],
    );

    useEffect(() => {
        const container = containerRef.current;
        if (!container || !active) {
            return undefined;
        }

        const capture = () => capturePosition(container);
        capture();
        container.addEventListener('scroll', capture, {passive: true});
        const stopObserving =
            trackMessages && typeof ResizeObserver !== 'undefined'
                ? observeScrollContent(container, capture)
                : undefined;
        return () => {
            container.removeEventListener('scroll', capture);
            stopObserving?.();
        };
    }, [containerRef, active, capturePosition, trackMessages]);

    useLayoutEffect(() => {
        const container = containerRef.current;
        const previousFirst = prevFirstMessage.current;
        prevFirstMessage.current = messages?.[0];
        const resumed = active && !wasActive.current;
        wasActive.current = active;
        const grew = messagesCount > prevMessagesCount.current && prevMessagesCount.current > 0;
        prevMessagesCount.current = messagesCount;
        if (!container || !active || resumed) {
            anchorRef.current = undefined;
            bottomGapRef.current = null;
            return;
        }

        if (grew && messages) {
            const anchor = anchorRef.current;
            if (
                anchor &&
                previousFirst !== undefined &&
                messages.findIndex((message) =>
                    previousFirst.id === undefined
                        ? message === previousFirst
                        : message.id === previousFirst.id,
                ) > 0
            ) {
                restoreMessageAnchor(container, anchor);
            }
        } else if (grew && bottomGapRef.current !== null) {
            // Preserve the count-only behavior for callers without message identities.
            container.scrollTop = container.scrollHeight - bottomGapRef.current;
        }

        capturePosition(container);
    }, [containerRef, messages, messagesCount, active, capturePosition]);
}
