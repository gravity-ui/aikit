import {Alert, Link} from '@gravity-ui/uikit';
import type {StoryObj} from '@storybook/react-webpack5';

import {MessageList, type MessageListProps} from '../../..';
import {ContentWrapper} from '../../../../../demo/ContentWrapper';
import type {TAssistantMessage} from '../../../../../types/messages';
import {ChatContentV2} from '../../../../templates/ChatContentV2';

const messages: TAssistantMessage[] = Array.from({length: 30}, (_, index) => ({
    id: String(index),
    role: 'assistant',
    content: `Message ${index + 1}`,
}));

export const WithPersistentAlert: StoryObj<MessageListProps> = {
    render: (args) => (
        <ContentWrapper width="480px" height="320px" display="flex">
            {args.scrollMode === 'external' && !args.virtualized ? (
                <ChatContentV2>
                    <MessageList {...args} />
                </ChatContentV2>
            ) : (
                <MessageList {...args} />
            )}
        </ContentWrapper>
    ),
    args: {
        messages,
        persistentAlert: (
            <Alert
                size="m"
                theme="info"
                message={
                    <>
                        Answers in this chat may be incomplete.{' '}
                        <Link href="https://gravity-ui.com/libraries/aikit">About AIKit</Link>
                    </>
                }
            />
        ),
    },
    argTypes: {
        persistentAlert: {control: false},
    },
};
