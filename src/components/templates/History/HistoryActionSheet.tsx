import {type KeyboardEvent, type TouchEvent, useCallback, useRef} from 'react';

import {Sheet, type SheetProps} from '@gravity-ui/uikit';

import {block} from '../../../utils/cn';

const b = block('history');

function stopTouchPropagation(event: TouchEvent) {
    event.stopPropagation();
}

export function navigateChatActions(event: KeyboardEvent<HTMLElement>) {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') {
        return;
    }

    const items = Array.from(
        event.currentTarget.querySelectorAll<HTMLElement>('[role="menuitem"][tabindex="0"]'),
    );
    const index = items.findIndex((item) => item === event.target);
    const previous = index < 0 ? items.length - 1 : Math.max(index - 1, 0);
    const next = event.key === 'ArrowDown' ? Math.min(index + 1, items.length - 1) : previous;
    event.preventDefault();
    event.stopPropagation();
    items[next]?.focus({preventScroll: true});
}

interface HistoryActionSheetProps extends Omit<SheetProps, 'visible'> {
    open: boolean;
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
    onOpenChange,
    disableEscapeKeyDown,
    disableOutsideClick,
    ...props
}: HistoryActionSheetProps) {
    const dismiss = () => onOpenChange?.(false);
    const contentRef = useRef<HTMLDivElement | null>(null);
    const focusContent = useCallback(() => {
        const content = contentRef.current;
        if (focusTextInput) {
            content?.querySelector('input')?.focus({preventScroll: true});
            return;
        }
        const initialTarget = keyboard
            ? content?.querySelector<HTMLElement>(
                  menu
                      ? '[role="menuitem"][tabindex="0"]'
                      : '[data-qa="history-delete-sheet-cancel"]:enabled',
              )
            : null;
        (initialTarget ?? content)?.focus({preventScroll: true});
    }, [focusTextInput, keyboard, menu]);

    const setContentRef = useCallback(
        (node: HTMLDivElement | null) => {
            contentRef.current = node;
            if (node) {
                focusContent();
            }
            onContentMountedChange?.(Boolean(node));
        },
        [focusContent, onContentMountedChange],
    );

    // A legacy Sheet starts its own exit on swipe or Android Back before it calls onClose.
    const isLegacySheetExiting = () => {
        const veil = contentRef.current?.closest('[role="dialog"]')?.previousElementSibling;
        return (
            veil instanceof HTMLElement &&
            veil.dataset.qa === 'sheet-veil' &&
            veil.style.opacity === '0'
        );
    };

    const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        if (isLegacySheetExiting()) {
            event.preventDefault();
            event.stopPropagation();
            return;
        }
        if (event.key === 'Escape' && open) {
            event.preventDefault();
            event.stopPropagation();
            if (!disableEscapeKeyDown) {
                dismiss();
            }
            return;
        }
        const content = event.currentTarget;
        const arrow = menu && (event.key === 'ArrowDown' || event.key === 'ArrowUp');
        if (!open || !content.contains(event.target as Node) || (event.key !== 'Tab' && !arrow)) {
            return;
        }

        if (arrow) {
            navigateChatActions(event);
            return;
        }

        const active = content.ownerDocument.activeElement;
        const selector = menu
            ? '[role="menuitem"][tabindex="0"]'
            : focusTextInput
              ? 'input:enabled, button:enabled'
              : 'button:enabled';
        const buttons = Array.from(content.querySelectorAll<HTMLElement>(selector));
        const index = buttons.findIndex((button) => button === active);
        const last = buttons[buttons.length - 1];
        event.preventDefault();
        const nextIndex = index + (event.shiftKey ? -1 : 1);
        const next = menu
            ? (buttons[index] ?? buttons[0])
            : (buttons[nextIndex] ?? (event.shiftKey ? last : buttons[0]));
        (next ?? content).focus({preventScroll: true});
    };

    return (
        <div
            style={{display: 'contents'}}
            onClickCapture={(event) => {
                // Older UIKit 7 sheets notify onClose only after the veil finishes animating.
                if (isLegacySheetExiting()) {
                    event.stopPropagation();
                    return;
                }
                if ((event.target as Element).getAttribute('data-qa') === 'sheet-veil') {
                    event.stopPropagation();
                    if (!disableOutsideClick) {
                        dismiss();
                    }
                }
            }}
            onTouchStartCapture={disableOutsideClick ? stopTouchPropagation : undefined}
            onTouchStart={stopTouchPropagation}
            onTouchMove={stopTouchPropagation}
            onTouchEnd={stopTouchPropagation}
            onTouchCancel={stopTouchPropagation}
        >
            <Sheet
                {...props}
                visible={open}
                onOpenChange={onOpenChange}
                disableEscapeKeyDown={disableEscapeKeyDown}
                disableOutsideClick={disableOutsideClick}
                onTransitionIn={focusContent}
                onClose={() => {
                    if (open) {
                        dismiss();
                    }
                    returnFocus?.()?.focus({preventScroll: true});
                }}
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
