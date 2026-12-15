import {type FormEvent, type RefObject, useLayoutEffect, useRef, useState} from 'react';

import {Button, Dialog, Flex, type InputControlSize, TextInput, useUniqId} from '@gravity-ui/uikit';

import type {ChatRenameConfig} from '../../../types';

import {i18n} from './i18n';

interface RenameChatDialogProps {
    chatId: string;
    name: string;
    config: ChatRenameConfig;
    onClose: () => void;
}

export function RenameChatForm({
    chatId,
    name,
    config,
    onClose,
    inputRef,
    size,
    onPendingChange,
}: RenameChatDialogProps & {
    inputRef?: RefObject<HTMLInputElement>;
    size?: InputControlSize;
    onPendingChange: (pending: boolean) => void;
}) {
    const {t} = i18n.useTranslation();
    const inFlight = useRef(false);
    const [draft, setDraft] = useState(name);
    const [submitting, setSubmitting] = useState(false);
    const pending = submitting || Boolean(config.isSaving?.(chatId));
    const [error, setError] = useState<string>();
    const nextName = draft.trim();

    const submit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        event.stopPropagation();
        if (pending || inFlight.current || !nextName || nextName === name) {
            return;
        }

        inFlight.current = true;
        setSubmitting(true);
        onPendingChange(true);
        setError(undefined);
        try {
            const validationError = config.validateName?.(nextName, chatId);
            if (validationError) {
                setError(validationError);
                return;
            }
            const result = await config.onRename(chatId, nextName);
            if (result) {
                setError(result.error);
                return;
            }
            onClose();
        } catch {
            setError(t('rename-error'));
        } finally {
            inFlight.current = false;
            setSubmitting(false);
            onPendingChange(false);
        }
    };

    return (
        <form onSubmit={submit} aria-busy={pending}>
            <Flex direction="column" gap="spacing-4">
                <TextInput
                    size={size}
                    controlRef={inputRef}
                    controlProps={{'aria-label': t('chat-name')}}
                    value={draft}
                    onUpdate={(value) => {
                        setDraft(value);
                        setError(undefined);
                    }}
                    readOnly={pending}
                    validationState={error ? 'invalid' : undefined}
                    errorMessage={error && <span role="alert">{error}</span>}
                />
                <Flex justifyContent="flex-end" gap="spacing-2">
                    <Button size={size} disabled={pending} onClick={onClose}>
                        {t('action-cancel')}
                    </Button>
                    <Button
                        size={size}
                        type="submit"
                        view="action"
                        loading={pending}
                        disabled={pending || !nextName || nextName === name}
                    >
                        {t('action-save')}
                    </Button>
                </Flex>
            </Flex>
        </form>
    );
}

export function RenameChatDialog({
    getReturnFocus,
    ...props
}: RenameChatDialogProps & {
    getReturnFocus: () => HTMLElement | null;
}) {
    const {t} = i18n.useTranslation();
    const titleId = useUniqId();
    const inputRef = useRef<HTMLInputElement>(null);
    const resolveReturnFocus = useRef(getReturnFocus);
    resolveReturnFocus.current = getReturnFocus;
    useLayoutEffect(() => {
        return () => {
            // Saving can remove the original trigger in the same commit that closes the dialog.
            requestAnimationFrame(() => {
                if (inputRef.current?.isConnected) {
                    return;
                }
                const target = resolveReturnFocus.current();
                if (
                    target?.isConnected &&
                    target.ownerDocument.activeElement === target.ownerDocument.body
                ) {
                    target.focus({preventScroll: true});
                }
            });
        };
    }, []);

    const [submitting, setSubmitting] = useState(false);
    const pending = submitting || Boolean(props.config.isSaving?.(props.chatId));

    return (
        <Dialog
            open
            aria-labelledby={titleId}
            onOpenChange={(open) => {
                if (!open && !pending) {
                    props.onClose();
                }
            }}
            initialFocus={inputRef}
            returnFocus={{
                get current() {
                    return getReturnFocus();
                },
            }}
            disableEscapeKeyDown={pending}
            disableOutsideClick={pending}
            hasCloseButton={!pending}
            maxWidth="s"
            fullWidth
        >
            <Dialog.Header id={titleId} caption={t('action-rename')} />
            <Dialog.Body>
                <RenameChatForm {...props} inputRef={inputRef} onPendingChange={setSubmitting} />
            </Dialog.Body>
        </Dialog>
    );
}
