import {useRef} from 'react';

import {Button, Flex, Text, useUniqId} from '@gravity-ui/uikit';

import {block} from '../../../utils/cn';

import {HistoryActionSheet} from './HistoryActionSheet';
import {i18n} from './i18n';

const b = block('history');

interface DeleteChatSheetProps {
    isVisible: boolean;
    isDeleting: boolean;
    onCancel: () => void;
    onConfirm: () => void;
}

export function DeleteChatSheet({
    isVisible,
    isDeleting,
    onCancel,
    onConfirm,
}: DeleteChatSheetProps) {
    const {t} = i18n.useTranslation();
    const sheetId = useUniqId();
    const cancelRef = useRef<HTMLButtonElement>(null);
    const title = t('delete-sheet-title');

    return (
        <HistoryActionSheet
            id={sheetId}
            title={title}
            open={isVisible}
            onTransitionInComplete={() => cancelRef.current?.focus({preventScroll: true})}
            onOpenChange={(open) => {
                if (!open) {
                    onCancel();
                }
            }}
            contentClassName={b('delete-sheet-content')}
            qa="history-delete-sheet"
        >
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
                    loading={isDeleting}
                    onClick={onConfirm}
                    qa="history-delete-sheet-confirm"
                >
                    {t('tooltip-delete')}
                </Button>
                <Button
                    ref={cancelRef}
                    view="flat"
                    size="xl"
                    width="max"
                    disabled={isDeleting}
                    onClick={onCancel}
                    qa="history-delete-sheet-cancel"
                >
                    {t('action-cancel')}
                </Button>
            </Flex>
        </HistoryActionSheet>
    );
}
