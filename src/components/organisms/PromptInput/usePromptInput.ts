import {useCallback, useContext, useEffect, useRef, useState, useSyncExternalStore} from 'react';

import {ChatStatus, TSubmitData} from '../../../types';

import {PromptDraftContext} from './promptDrafts';

const noSubscription = () => () => {};
const noDraft = () => undefined;

/**
 * Hook props for managing PromptInput state
 */
export type UsePromptInputProps = {
    /** Callback when message is sent */
    onSend: (data: TSubmitData) => Promise<void | false>;
    resetKey?: string | number;
    captureSubmission?: (content: string) => {
        restore: () => void;
        hasChanged: () => boolean;
        clear: () => void;
    };
    /** Callback when sending is cancelled */
    onCancel?: () => Promise<void>;
    /** Initial value */
    initialValue?: string;
    /** Maximum length of input */
    maxLength?: number;
    /** Disabled state */
    disabled?: boolean;
    /** Chat status to determine input behavior */
    status?: ChatStatus;
    /** Called whenever the hook changes its internal value. */
    onValueChange?: (value: string) => void;
};

/**
 * Hook return type for PromptInput state management
 */
export type UsePromptInputReturn = {
    sendError?: boolean;
    /** Current input value */
    value: string;
    /** Can submit the form */
    canSubmit: boolean;
    /** Submit button state */
    submitButtonState: 'enabled' | 'disabled' | 'loading' | 'cancelable';
    /** Is input disabled (when loading) */
    isInputDisabled: boolean;
    /** Handle input change */
    handleChange: (value: string) => void;
    /** Handle key down */
    handleKeyDown: (event: React.KeyboardEvent<HTMLTextAreaElement>) => void;
    /** Handle submit */
    handleSubmit: () => Promise<void>;
    submit: (data?: TSubmitData) => Promise<void>;
    clearFailedDraft: () => boolean;
    /** Attachments */
    attachments: File[];
    /** Set attachments */
    setAttachments: (files: File[]) => void;
};

/**
 * Custom hook for managing PromptInput state and behavior
 *
 * @param props - Hook props
 * @returns Hook return value with state and handlers
 */
export function usePromptInput(props: UsePromptInputProps): UsePromptInputReturn {
    const {
        onSend,
        onCancel,
        initialValue = '',
        maxLength,
        disabled = false,
        status = 'ready',
        onValueChange,
        resetKey,
        captureSubmission,
    } = props;

    const draft = useContext(PromptDraftContext);
    const [localValue, setLocalValue] = useState(initialValue);
    const entry = useSyncExternalStore(
        draft?.subscribe ?? noSubscription,
        draft?.getSnapshot ?? noDraft,
        draft?.getSnapshot ?? noDraft,
    );
    const value = entry?.text ?? localValue;
    const [sending, setSending] = useState(false);
    const [sendError, setSendError] = useState(false);
    const mounted = useRef(true);
    useEffect(() => {
        mounted.current = true;
        return () => {
            mounted.current = false;
        };
    }, []);
    const revision = useRef(0);
    const inFlight = useRef(false);
    const [attachments, updateAttachments] = useState<File[]>([]);
    const setAttachments = useCallback((files: File[]) => {
        revision.current++;
        updateAttachments(files);
    }, []);
    const failedDraft = useRef<(() => boolean) | null>(null);
    const previousResetKey = useRef(resetKey);
    useEffect(() => {
        if (previousResetKey.current !== resetKey) {
            previousResetKey.current = resetKey;
            revision.current++;
            failedDraft.current = null;
        }
    }, [resetKey]);

    const updateValue = useCallback(
        (nextValue: string, state?: 'failed' | 'sending') => {
            revision.current++;
            setSendError(false);
            if (!draft) {
                setLocalValue(nextValue);
            }
            const nextEntry = draft?.write(nextValue, state);
            onValueChange?.(nextValue);
            return nextEntry;
        },
        [draft, onValueChange],
    );
    const isSubmitted = status === 'submitted' || sending;

    const trimmedValue = value.trim();
    const canSubmit = !disabled && !isSubmitted && trimmedValue.length > 0;

    // Map ChatStatus to submit button state
    // ChatStatus.ready → submitButtonState.enabled
    // ChatStatus.error → submitButtonState.enabled
    // ChatStatus.streaming → submitButtonState.cancelable
    // ChatStatus.streaming_loading → submitButtonState.cancelable (same as streaming)
    // ChatStatus.submitted → submitButtonState.loading
    let submitButtonState: 'enabled' | 'disabled' | 'loading' | 'cancelable' = 'disabled';

    // disabled by props or empty value and status is ready
    if (disabled) {
        submitButtonState = 'disabled';
    } else if (!trimmedValue && (status === 'ready' || status === 'error')) {
        submitButtonState = 'disabled';
    } else {
        switch (status) {
            case 'ready':
            case 'error':
                submitButtonState = 'enabled';
                break;
            case 'streaming':
            case 'streaming_loading':
                submitButtonState = onCancel ? 'cancelable' : 'enabled';
                break;
            case 'submitted':
                submitButtonState = 'loading';
                break;
            default:
                submitButtonState = 'enabled';
        }
    }

    // Input is disabled when loading
    if (sending && submitButtonState !== 'cancelable') {
        submitButtonState = 'loading';
    }
    const isInputDisabled = submitButtonState === 'loading';

    const handleChange = useCallback(
        (newValue: string) => {
            if (maxLength && newValue.length > maxLength) {
                return;
            }
            updateValue(newValue);
        },
        [maxLength, updateValue],
    );

    const submit = useCallback(
        async (override?: TSubmitData) => {
            const content = override?.content.trim() ?? trimmedValue;
            if (disabled || isSubmitted || inFlight.current || !content) {
                return;
            }
            const draftValue = value;
            const submitData: TSubmitData = {
                ...override,
                content,
                ...(attachments.length > 0 && {attachments}),
            };
            inFlight.current = true;
            setSending(true);
            setSendError(false);
            failedDraft.current = null;
            const selectionSnapshot = captureSubmission?.(content);
            const clearedDraft = updateValue('', 'sending');
            updateAttachments([]);
            const clearedRevision = revision.current;
            const restore = () => {
                if (clearedDraft && !draft?.isCurrent(clearedDraft)) {
                    return false;
                }
                if (!mounted.current) {
                    // A different chat is mounted. Restore only the original chat's text.
                    draft?.write(draftValue, 'failed');
                    return false;
                }
                if (revision.current !== clearedRevision || selectionSnapshot?.hasChanged()) {
                    return false;
                }
                const restored = updateValue(draftValue, 'failed');
                updateAttachments(attachments);
                selectionSnapshot?.restore();
                const restoredRevision = revision.current;
                failedDraft.current = () => {
                    if (
                        !mounted.current ||
                        revision.current !== restoredRevision ||
                        (restored && !draft?.isCurrent(restored)) ||
                        selectionSnapshot?.hasChanged()
                    ) {
                        return false;
                    }
                    updateValue('');
                    updateAttachments([]);
                    selectionSnapshot?.clear();
                    return true;
                };
                return true;
            };
            let sent = false;
            try {
                const result = await onSend(submitData);
                sent = result !== false;
                if (!sent) {
                    restore();
                }
            } catch {
                if (restore()) {
                    setSendError(true);
                }
            } finally {
                clearedDraft?.finishSend?.(sent);
                inFlight.current = false;
                if (mounted.current) {
                    setSending(false);
                }
            }
        },
        [
            disabled,
            isSubmitted,
            trimmedValue,
            draft,
            value,
            attachments,
            onSend,
            updateValue,
            captureSubmission,
        ],
    );

    const clearFailedDraft = useCallback(() => {
        const clear = failedDraft.current;
        failedDraft.current = null;
        if (clear) {
            return clear();
        }
        // A remounted input inherits only text. Any local edit or reset invalidates Retry.
        if (mounted.current && revision.current === 0 && entry?.failed && draft?.isCurrent(entry)) {
            updateValue('');
            return true;
        }
        return false;
    }, [draft, entry, updateValue]);

    const handleSubmit = useCallback(async () => {
        if (submitButtonState === 'cancelable' && onCancel) {
            await onCancel();
            return;
        }
        await submit();
    }, [submitButtonState, onCancel, submit]);

    const handleKeyDown = useCallback(
        (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
            if (event.nativeEvent.isComposing || event.defaultPrevented) {
                return;
            }
            const isEnter = event.code === 'Enter' || event.code === 'NumpadEnter';

            // Insert new line on Ctrl/Cmd + Enter
            if (isEnter && (event.ctrlKey || event.metaKey)) {
                updateValue(`${value}\n`);
                event.preventDefault();
                return;
            }

            // Prevent submission if can't submit
            if (isEnter && !event.shiftKey && !canSubmit) {
                event.preventDefault();
                return;
            }

            // Submit on Enter (without Shift)
            if (isEnter && !event.shiftKey && canSubmit) {
                event.preventDefault();
                handleSubmit();
            }
        },
        [canSubmit, handleSubmit, updateValue, value],
    );

    return {
        value,
        sendError,
        canSubmit,
        submitButtonState,
        isInputDisabled,
        handleChange,
        handleKeyDown,
        handleSubmit,
        submit,
        clearFailedDraft,
        attachments,
        setAttachments,
    };
}
