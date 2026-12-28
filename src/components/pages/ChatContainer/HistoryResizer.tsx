import {type RefObject, useLayoutEffect, useRef, useState} from 'react';

import {block} from '../../../utils/cn';

import {i18n} from './i18n';
import type {ChatContainerProps} from './types';

const b = block('chat-container');
const MIN_WIDTH = 216;
const MAX_WIDTH = 480;
const MIN_CHAT_WIDTH = 480;
const KEY_STEP = 8;

function readWidth(key?: string) {
    if (key) {
        try {
            const width = Number(window.localStorage.getItem(key));
            if (Number.isFinite(width) && width >= MIN_WIDTH && width <= MAX_WIDTH) {
                return width;
            }
        } catch {
            // Storage can be blocked by the browser.
        }
    }
    return undefined;
}

export function useHistoryResize(
    option: ChatContainerProps['historySidebarResize'],
    layoutWidth: number,
) {
    const config = typeof option === 'object' ? option : undefined;
    const controlled = config?.width !== undefined;
    const key = controlled ? undefined : config?.storageKey;
    const [preferred, setPreferred] = useState<number>();

    useLayoutEffect(() => {
        setPreferred(readWidth(key));
    }, [key]);

    const max = Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, layoutWidth - MIN_CHAT_WIDTH));
    const requested = config?.width ?? preferred ?? config?.defaultWidth;
    const initial = Math.min(layoutWidth * 0.3, 240);
    const width = Math.min(
        max,
        Math.max(
            MIN_WIDTH,
            Math.round(requested !== undefined && Number.isFinite(requested) ? requested : initial),
        ),
    );

    function onChange(next: number) {
        if (!controlled) {
            setPreferred(next);
        }
        config?.onWidthChange?.(next);
    }

    function onCommit(next: number) {
        if (key) {
            try {
                window.localStorage.setItem(key, String(next));
            } catch {
                // Keep the in-memory preference if saving is unavailable.
            }
        }
    }

    return {width, max, onChange, onCommit};
}

export function HistoryResizer({
    width,
    max,
    onChange,
    onCommit,
    historyButtonRef,
}: ReturnType<typeof useHistoryResize> & {historyButtonRef: RefObject<HTMLElement | null>}) {
    const {t} = i18n.useTranslation();
    const dividerRef = useRef<HTMLDivElement>(null);

    useLayoutEffect(() => {
        const divider = dividerRef.current;
        return () => {
            if (divider && divider.ownerDocument.activeElement === divider) {
                historyButtonRef.current?.focus({preventScroll: true});
            }
        };
    }, [historyButtonRef]);

    const drag = useRef<{
        id: number;
        x: number;
        start: number;
        direction: number;
        last?: number;
    } | null>(null);
    const clamp = (value: number) => Math.min(max, Math.max(MIN_WIDTH, Math.round(value)));
    const direction = (element: HTMLElement) =>
        getComputedStyle(element).direction === 'rtl' ? -1 : 1;

    return (
        <div
            ref={dividerRef}
            className={b('history-resizer')}
            role="separator"
            aria-label={t('resize-history')}
            aria-orientation="vertical"
            aria-valuemin={MIN_WIDTH}
            aria-valuemax={max}
            aria-valuenow={width}
            tabIndex={0}
            onKeyDown={(event) => {
                const step = KEY_STEP * direction(event.currentTarget);
                let next: number;
                switch (event.key) {
                    case 'ArrowLeft':
                        next = clamp(width - step);
                        break;
                    case 'ArrowRight':
                        next = clamp(width + step);
                        break;
                    case 'Home':
                        next = MIN_WIDTH;
                        break;
                    case 'End':
                        next = max;
                        break;
                    default:
                        return;
                }
                event.preventDefault();
                if (next !== width) {
                    onChange(next);
                    onCommit(next);
                }
            }}
            onPointerDown={(event) => {
                if (event.button !== 0 || !event.isPrimary || drag.current) {
                    return;
                }
                event.currentTarget.setPointerCapture(event.pointerId);
                drag.current = {
                    id: event.pointerId,
                    x: event.clientX,
                    start: width,
                    direction: direction(event.currentTarget),
                };
            }}
            onPointerMove={(event) => {
                const current = drag.current;
                if (current?.id !== event.pointerId) {
                    return;
                }
                const next = clamp(current.start + (event.clientX - current.x) * current.direction);
                if (next !== (current.last ?? current.start)) {
                    current.last = next;
                    onChange(next);
                }
            }}
            onLostPointerCapture={(event) => {
                const current = drag.current;
                if (current?.id === event.pointerId) {
                    drag.current = null;
                    if (current.last !== undefined) {
                        onCommit(current.last);
                    }
                }
            }}
        />
    );
}
