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
    const {t} = i18n.useTranslation();
    const title = t('delete-sheet-title');

    return (
        <>
            <Flex direction="column" gap="spacing-2">
                <Text as="div" variant="header-2">
                    {title}
                </Text>
                <Text as="div" variant="body-2">
                    {t('delete-sheet-message')}
                </Text>
            </Flex>
            <Flex direction="column" gap="spacing-2" marginBlockStart="spacing-5">
                <Button
                    view="outlined-danger"
                    size="xl"
                    width="max"
                    disabled={disabled}
                    loading={isDeleting}
                    onClick={onConfirm}
                    qa="history-delete-sheet-confirm"
                >
                    {t('tooltip-delete')}
                </Button>
                <Button
                    view="flat"
                    size="xl"
                    width="max"
                    disabled={disabled || isDeleting}
                    onClick={onCancel}
                    qa="history-delete-sheet-cancel"
                >
                    {t('action-cancel')}
                </Button>
            </Flex>
        </>
    );
}
