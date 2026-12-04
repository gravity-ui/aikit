import {Button, Flex, Text} from '@gravity-ui/uikit';

import {i18n} from './i18n';

interface DeleteChatConfirmationProps {
    disabled: boolean;
    isDeleting: boolean;
    onCancel: () => void;
    onConfirm: () => void;
}

export function DeleteChatConfirmation({
    disabled,
    isDeleting,
    onCancel,
    onConfirm,
}: DeleteChatConfirmationProps) {
    const title = i18n('delete-sheet-title');

    return (
        <>
            <Flex direction="column" gap={2}>
                <Text as="div" variant="header-2">
                    {title}
                </Text>
                <Text as="div" variant="body-2">
                    {i18n('delete-sheet-message')}
                </Text>
            </Flex>
            <Flex direction="column" gap={2} spacing={{mt: 5}}>
                <Button
                    view="outlined-danger"
                    size="xl"
                    width="max"
                    disabled={disabled}
                    loading={isDeleting}
                    onClick={onConfirm}
                    qa="history-delete-sheet-confirm"
                >
                    {i18n('tooltip-delete')}
                </Button>
                <Button
                    view="flat"
                    size="xl"
                    width="max"
                    disabled={disabled || isDeleting}
                    onClick={onCancel}
                    qa="history-delete-sheet-cancel"
                >
                    {i18n('action-cancel')}
                </Button>
            </Flex>
        </>
    );
}
