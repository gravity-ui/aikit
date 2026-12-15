import {type KeyboardEvent, type TouchEvent, useCallback, useRef} from 'react';

import {Sheet, type SheetProps, useLayoutEffect} from '@gravity-ui/uikit';

import {block} from '../../../utils/cn';

const b = block('history');

function stopTouchPropagation(event: TouchEvent) {
    event.stopPropagation();
}

interface HistoryActionSheetProps extends SheetProps {
    menu?: boolean;
    focusTextInput?: boolean;
    keyboard?: boolean;
    onContentMountedChange?: (mounted: boolean) => void;
    returnFocus?: () => HTMLElement | null;
}

export function HistoryActionSheet({
    children,
    open,
    menu,
    focusTextInput,
    keyboard,
    onContentMountedChange,
    returnFocus,
    ...props
}: HistoryActionSheetProps) {
    const contentRef = useRef<HTMLDivElement | null>(null);
    const setContentRef = useCallback(
        (node: HTMLDivElement | null) => {
            contentRef.current = node;
            onContentMountedChange?.(Boolean(node));
        },
        [onContentMountedChange],
    );

    const focusContent = useCallback(() => {
        const content = contentRef.current;
        if (focusTextInput) {
            content?.querySelector('input')?.focus({preventScroll: true});
            return;
        }
        const initialTarget = keyboard
            ? content?.querySelector<HTMLButtonElement>(
                  menu
                      ? '[role="menuitem"]:enabled'
                      : '[data-qa="history-delete-sheet-cancel"]:enabled',
              )
            : null;
        (initialTarget ?? content)?.focus({preventScroll: true});
    }, [focusTextInput, keyboard, menu]);

    useLayoutEffect(() => {
        if (open) {
            focusContent();
        }
    }, [focusContent, open]);

    const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        const content = event.currentTarget;
        const arrow = menu && (event.key === 'ArrowDown' || event.key === 'ArrowUp');
        if (!open || !content.contains(event.target as Node) || (event.key !== 'Tab' && !arrow)) {
            return;
        }

        const active = content.ownerDocument.activeElement;
        const buttons = Array.from(
            content.querySelectorAll<HTMLElement>(
                focusTextInput ? 'input:enabled, button:enabled' : 'button:enabled',
            ),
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
                    ref={setContentRef}
                    tabIndex={-1}
                    onFocus={(event) => event.stopPropagation()}
                    onKeyDownCapture={handleKeyDown}
                >
                    {children}
                </div>
            </Sheet>
        </div>
    );
}
