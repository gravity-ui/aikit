import {useState} from 'react';

import {Flex, Switch, Text, ThemeProvider} from '@gravity-ui/uikit';

import {ChatContainer} from '../..';
import {StoryPlayground} from '../../../../../demo/StoryPlayground/StoryPlayground';
import {useLocalStorageChatNames} from '../../../../../hooks/useLocalStorageChatNames';
import type {ChatRenameConfig, ChatType} from '../../../../../types';

const initialChat: ChatType = {
    id: 'release-notes',
    name: 'Release notes',
    createTime: null,
    lastMessage: 'Can you summarize the latest changes?',
};

function RenameExample({
    mode,
    mobile,
    historyLayout = 'adaptive',
}: {
    mode: 'backend' | 'local';
    mobile?: boolean;
    historyLayout?: 'adaptive' | 'popup';
}) {
    const [chat, setChat] = useState(initialChat);
    const [enabled, setEnabled] = useState(true);
    const [fail, setFail] = useState(false);
    const localRename = useLocalStorageChatNames('aikit-storybook:rename-demo');
    const backendRename: ChatRenameConfig = {
        validateName: (name) => (name === 'Reserved' ? 'This name is reserved.' : undefined),
        onRename: async (id, name) => {
            await new Promise<void>((resolve) => setTimeout(resolve, 750));
            if (fail) {
                setFail(false);
                return {error: 'The server rejected this name.'};
            }
            setChat((current) => (current.id === id ? {...current, name} : current));
            return undefined;
        },
    };

    const rename = mode === 'local' ? localRename : backendRename;

    return (
        <StoryPlayground
            previewStyle={{width: 'min(900px, calc(100vw - 72px))', height: '500px'}}
            controls={
                <Flex direction="column" gap="spacing-3">
                    <Switch checked={enabled} onUpdate={setEnabled}>
                        Enable renaming
                    </Switch>
                    {mode === 'backend' && (
                        <>
                            <Switch checked={fail} onUpdate={setFail}>
                                Reject the next save
                            </Switch>
                            <Text variant="body-2">
                                Use Reserved to see a validation error before saving.
                            </Text>
                        </>
                    )}
                </Flex>
            }
        >
            <ThemeProvider theme={mobile ? 'dark' : 'light'} scoped>
                <ChatContainer
                    chats={[chat]}
                    activeChat={chat}
                    onSendMessage={async () => {}}
                    historyLayout={historyLayout}
                    isMobile={mobile}
                    historyProps={{
                        groupBy: 'none',
                        rename: enabled ? rename : undefined,
                    }}
                />
            </ThemeProvider>
        </StoryPlayground>
    );
}

export const RenameChatWithBackend = {
    parameters: {layout: 'fullscreen'},
    render: () => <RenameExample mode="backend" />,
};

export const RenameChatInLocalStorage = {
    parameters: {layout: 'fullscreen'},
    args: {mobile: false, historyLayout: 'adaptive' as const},
    render: (args: {mobile?: boolean; historyLayout?: 'adaptive' | 'popup'}) => (
        <RenameExample mode="local" {...args} />
    ),
};
