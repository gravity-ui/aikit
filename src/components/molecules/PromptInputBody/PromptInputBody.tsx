import {ReactNode, forwardRef, useRef, useState} from 'react';

import type {TextAreaProps} from '@gravity-ui/uikit';
import {TextArea, useControlledState, useForkRef} from '@gravity-ui/uikit';

import {useMobileControlSize} from '../../../hooks/useMobileControlSize';
import type {PromptInlineContextRange} from '../../../types';
import {block} from '../../../utils/cn';

import {PromptInputHighlights} from './PromptInputHighlights';
import {PromptInputSuggestionHint} from './PromptInputSuggestionHint';
import {i18n} from './i18n';
import {isTouchDevice} from './isTouchDevice';

import './PromptInputBody.scss';

const b = block('prompt-input-body');

export type PromptSuggestionAcceptKey = 'Tab' | 'ArrowRight' | 'Space';

const INSERTED_CONTENT_INPUT_TYPES = ['insertFromPaste', 'insertFromDrop'];

const scheduleCaretAtEndIfCollapsed = (textarea: HTMLTextAreaElement) => {
    requestAnimationFrame(() => {
        if (
            textarea.isConnected &&
            textarea.ownerDocument.activeElement === textarea &&
            textarea.selectionStart === textarea.selectionEnd
        ) {
            const caretPosition = textarea.value.length;
            textarea.setSelectionRange(caretPosition, caretPosition);
        }
    });
};

/**
 * Props for the PromptInputBody component
 */
export type PromptInputBodyProps = {
    /** Value of the textarea */
    value?: string;
    /** Text ranges highlighted as inline context chips. */
    inlineContextRanges?: readonly PromptInlineContextRange[];
    /** Placeholder text */
    placeholder?: string;
    /** Suggested prompt shown instead of the placeholder; Tab, ArrowRight, or Space on touch devices inserts it into the empty input */
    suggestion?: string;
    /** Text shown after the suggestion, separated by a space, such as `>`; it is not inserted into the input */
    suggestionSuffix?: string;
    /** Show which key inserts the suggestion under its text, instead of `suggestionSuffix` */
    showSuggestionHint?: boolean;
    /** Called when the suggestion is inserted */
    onSuggestionAccept?: (key: PromptSuggestionAcceptKey) => void;
    /** Maximum length of input */
    maxLength?: number;
    /** Size of the textarea. Defaults to `l`, or `xl` in mobile mode */
    size?: TextAreaProps['size'];
    /** Minimum number of rows */
    minRows?: number;
    /** Maximum number of rows */
    maxRows?: number;
    /** Auto focus on mount */
    autoFocus?: boolean;
    /** Disabled state for input */
    disabledInput?: boolean;
    controlProps?: TextAreaProps['controlProps'];
    /** Change handler */
    onChange?: (value: string) => void;
    /** Key down handler */
    onKeyDown?: (event: React.KeyboardEvent<HTMLTextAreaElement>) => void;
    /** Custom content to replace the default textarea */
    children?: ReactNode;
    /** Additional CSS class */
    className?: string;
    /** Additional CSS class for input element */
    inputClassName?: string;
    /** QA/test identifier */
    qa?: string;
};

/**
 * PromptInputBody component displays the main input area
 * with textarea or custom content
 *
 * @param props - Component props
 * @returns React component
 */
export const PromptInputBody = forwardRef<HTMLTextAreaElement, PromptInputBodyProps>(
    (props, ref) => {
        const {
            controlProps,
            value: valueProp,
            inlineContextRanges,
            placeholder,
            suggestion,
            suggestionSuffix,
            showSuggestionHint = false,
            onSuggestionAccept,
            maxLength,
            size,
            minRows = 1,
            maxRows = 15,
            autoFocus = false,
            disabledInput = false,
            onChange,
            onKeyDown,
            children,
            className,
            inputClassName,
            qa,
        } = props;

        const {t} = i18n.useTranslation();
        const resolvedSize = useMobileControlSize(size, 'l', 'xl');
        const [value, setValue] = useControlledState(valueProp, '', onChange);
        const isInsertedContentRef = useRef(false);
        const [input, setInput] = useState<HTMLTextAreaElement | null>(null);
        const mergedInputRef = useForkRef(setInput, ref);
        const hasHandledInitialFocusRef = useRef(false);
        const pendingInitialPointerIdRef = useRef<number | null>(null);

        const handlePointerDown = (event: React.PointerEvent<HTMLTextAreaElement>) => {
            pendingInitialPointerIdRef.current =
                !hasHandledInitialFocusRef.current && event.isPrimary && event.button === 0
                    ? event.pointerId
                    : null;
        };

        const handlePointerUp = (event: React.PointerEvent<HTMLTextAreaElement>) => {
            if (pendingInitialPointerIdRef.current !== event.pointerId) {
                return;
            }

            pendingInitialPointerIdRef.current = null;
            scheduleCaretAtEndIfCollapsed(event.currentTarget);
        };

        const handlePointerCancel = (event: React.PointerEvent<HTMLTextAreaElement>) => {
            if (pendingInitialPointerIdRef.current === event.pointerId) {
                pendingInitialPointerIdRef.current = null;
            }
        };

        const handleFocus = (event: React.FocusEvent<HTMLTextAreaElement>) => {
            if (hasHandledInitialFocusRef.current) {
                return;
            }

            hasHandledInitialFocusRef.current = true;

            const textarea = event.currentTarget;
            if (!textarea.value) {
                pendingInitialPointerIdRef.current = null;
                return;
            }

            if (pendingInitialPointerIdRef.current === null) {
                scheduleCaretAtEndIfCollapsed(textarea);
            }
        };

        const availableSuggestion =
            suggestion?.trim() && suggestion.length <= (maxLength ?? Infinity)
                ? suggestion
                : undefined;
        const shownSuggestion =
            availableSuggestion && suggestionSuffix && !showSuggestionHint
                ? `${availableSuggestion}\u00A0${suggestionSuffix}`
                : availableSuggestion;
        const activeSuggestion = value ? undefined : availableSuggestion;
        const hintedSuggestion = showSuggestionHint && input ? activeSuggestion : undefined;

        const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
            const {key, currentTarget} = event;
            const hasModifier = event.altKey || event.ctrlKey || event.metaKey || event.shiftKey;

            if (
                activeSuggestion &&
                !currentTarget.readOnly &&
                (key === 'Tab' || key === 'ArrowRight') &&
                !hasModifier &&
                !event.nativeEvent.isComposing
            ) {
                event.preventDefault();
                setValue(activeSuggestion);
                onSuggestionAccept?.(key);
                return;
            }

            onKeyDown?.(event);
        };

        const handleInputCapture = ({nativeEvent}: React.FormEvent) => {
            isInsertedContentRef.current =
                nativeEvent instanceof InputEvent &&
                INSERTED_CONTENT_INPUT_TYPES.includes(nativeEvent.inputType);
        };

        const handleUpdate = (nextValue: string) => {
            const isSpaceTyped = nextValue === ' ' && !isInsertedContentRef.current;

            if (activeSuggestion && isSpaceTyped && isTouchDevice()) {
                setValue(activeSuggestion);
                onSuggestionAccept?.('Space');
                return;
            }

            setValue(nextValue);
        };

        // If custom content is provided, render it
        if (children) {
            return (
                <div className={b(null, className)} data-qa={qa}>
                    {children}
                </div>
            );
        }

        // Render default textarea
        return (
            <div
                className={b(
                    {
                        'with-highlights': Boolean(inlineContextRanges?.length),
                        'with-suggestion-hint': Boolean(hintedSuggestion),
                    },
                    className,
                )}
                data-qa={qa}
                onInputCapture={handleInputCapture}
            >
                {input && Boolean(inlineContextRanges?.length) && value && (
                    <PromptInputHighlights
                        input={input}
                        ranges={inlineContextRanges ?? []}
                        value={value}
                    />
                )}
                {input && hintedSuggestion && (
                    <PromptInputSuggestionHint
                        input={input}
                        suggestion={hintedSuggestion}
                        size={resolvedSize}
                    />
                )}
                <TextArea
                    controlRef={mergedInputRef}
                    id={controlProps?.id}
                    size={resolvedSize}
                    value={value}
                    placeholder={shownSuggestion || placeholder}
                    minRows={minRows}
                    maxRows={maxRows}
                    autoFocus={autoFocus}
                    disabled={disabledInput}
                    onUpdate={handleUpdate}
                    onFocus={handleFocus}
                    onKeyDown={handleKeyDown}
                    view="clear"
                    className={b('textarea')}
                    controlProps={{
                        // A native title is a fallback for an unlabeled field without its own placeholder.
                        title:
                            placeholder?.trim() && !availableSuggestion
                                ? undefined
                                : placeholder?.trim() || t('message'),
                        ...controlProps,
                        className: b('textarea-control', inputClassName),
                        maxLength,
                        onPointerDown: handlePointerDown,
                        onPointerUp: handlePointerUp,
                        onPointerCancel: handlePointerCancel,
                    }}
                />
            </div>
        );
    },
);

PromptInputBody.displayName = 'PromptInputBody';
