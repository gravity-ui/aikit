import {type TouchEvent, useCallback, useEffect, useRef} from 'react';

import {Sheet, type SheetProps, useLayoutEffect} from '@gravity-ui/uikit';

import {block} from '../../../utils/cn';

const b = block('history');

function stopTouchPropagation(event: TouchEvent) {
    event.stopPropagation();
}

interface HistoryActionSheetProps extends SheetProps {
    menu?: boolean;
    keyboard?: boolean;
    returnFocus?: () => HTMLElement | null;
}

export function HistoryActionSheet({
    children,
    open,
    menu,
    keyboard,
    returnFocus,
    ...props
}: HistoryActionSheetProps) {
    const contentRef = useRef<HTMLDivElement>(null);

    const focusContent = useCallback(() => {
        const content = contentRef.current;
        const initialTarget = keyboard
            ? content?.querySelector<HTMLButtonElement>(
                  menu
                      ? '[role="menuitem"]:enabled'
                      : '[data-qa="history-delete-sheet-cancel"]:enabled',
              )
            : null;
        (initialTarget ?? content)?.focus({preventScroll: true});
    }, [keyboard, menu]);

    useLayoutEffect(() => {
        if (open) {
            focusContent();
        }
    }, [focusContent, open]);

    useEffect(() => {
        if (!open) {
            return undefined;
        }

        const handleKeyDown = (event: KeyboardEvent) => {
            const arrow = menu && (event.key === 'ArrowDown' || event.key === 'ArrowUp');
            const content = contentRef.current;
            if (!content || (event.key !== 'Tab' && !arrow)) {
                return;
            }
            const active = content.ownerDocument.activeElement;
            const buttons = Array.from(
                content.querySelectorAll<HTMLButtonElement>('button:enabled'),
            );
            const index = buttons.findIndex((button) => button === active);
            const last = buttons[buttons.length - 1];
            if (event.key === 'Tab') {
                event.preventDefault();
                const nextIndex = index + (event.shiftKey ? -1 : 1);
                const next = menu
                    ? (buttons[index] ?? buttons[0])
                    : (buttons[nextIndex] ?? (event.shiftKey ? last : buttons[0]));
                (next ?? content).focus({preventScroll: true});
            } else if (index === -1) {
                event.preventDefault();
                (event.key === 'ArrowUp' ? last : buttons[0])?.focus({preventScroll: true});
            }
        };

        document.addEventListener('keydown', handleKeyDown, true);
        return () => document.removeEventListener('keydown', handleKeyDown, true);
    }, [menu, open]);

    return (
        <div
            style={{display: 'contents'}}
            onTouchStart={stopTouchPropagation}
            onTouchMove={stopTouchPropagation}
            onTouchEnd={stopTouchPropagation}
            onTouchCancel={stopTouchPropagation}
        >
            <Sheet
                {...props}
                open={open}
                onTransitionIn={focusContent}
                onTransitionOutComplete={() => returnFocus?.()?.focus({preventScroll: true})}
            >
                <div
                    className={b('sheet-focus-target')}
                    ref={contentRef}
                    tabIndex={-1}
                    onFocus={(event) => event.stopPropagation()}
                >
                    {children}
                </div>
            </Sheet>
        </div>
    );
}
