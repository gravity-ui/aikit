import {useState} from 'react';

import type {StoryObj} from '@storybook/react-webpack5';

import {
    type BuiltInMascotBlur,
    type BuiltInMascotRole,
    type BuiltInMascotShape,
    ChatContainer,
    type ChatContainerProps,
} from '../..';
import type {ChatStatus, TChatMessage, TSubmitData} from '../../../../../types';

import {type Story, createMessageId, defaultDecorators} from './shared';

function MascotChat(args: ChatContainerProps) {
    const [messages, setMessages] = useState<TChatMessage[]>([]);
    const [status, setStatus] = useState<ChatStatus>('ready');
    const handleSend = async ({content}: TSubmitData) => {
        setMessages((current) => [
            ...current,
            {id: createMessageId('user'), role: 'user', content},
        ]);
        setStatus('submitted');
        await new Promise((resolve) => setTimeout(resolve, 400));
        setMessages((current) => [
            ...current,
            {id: createMessageId('assistant'), role: 'assistant', content: 'Mascot state demo'},
        ]);
        setStatus('ready');
    };
    return (
        <ChatContainer
            {...args}
            messages={messages}
            status={status}
            onSendMessage={handleSend}
            onCancel={async () => setStatus('ready')}
        />
    );
}

export const WithMascot: Story = {
    args: {
        welcomeConfig: {title: 'Mascot support', description: 'Type to see reading'},
        showMascot: true,
    },
    decorators: defaultDecorators,
    render: (args) => <MascotChat {...args} />,
};

type MascotAppearanceArgs = {
    role: BuiltInMascotRole;
    shape: BuiltInMascotShape | 'preset';
    blur: BuiltInMascotBlur;
    bodyCenterColor?: string;
    bodyEdgeColor?: string;
    eyeColor?: string;
    pupilColor?: string;
};

export const MascotColors: StoryObj<ChatContainerProps & MascotAppearanceArgs> = {
    args: {
        ...WithMascot.args,
        welcomeConfig: {
            title: 'Customize the mascot',
            description: 'Choose a role or customize the mascot. Send a message to see it in chat.',
        },
        role: 'developer',
        shape: 'preset',
        blur: 'progressive',
    },
    argTypes: {
        role: {
            control: 'select',
            options: [
                'assistant',
                'developer',
                'analyst',
                'monitoring',
                'researcher',
                'orchestrator',
            ],
        },
        shape: {
            control: 'select',
            options: ['preset', 'pair', 'brackets', 'tiles', 'loader', 'fan', 'segments'],
        },
        blur: {control: 'select', options: ['progressive', 'uniform', 'none']},
        bodyCenterColor: {control: 'color'},
        bodyEdgeColor: {control: 'color'},
        eyeColor: {control: 'color'},
        pupilColor: {control: 'color'},
    },
    decorators: defaultDecorators,
    render: ({
        role,
        shape,
        blur,
        bodyCenterColor,
        bodyEdgeColor,
        eyeColor,
        pupilColor,
        ...args
    }) => (
        <MascotChat
            {...args}
            mascotConfig={{
                ...args.mascotConfig,
                builtIn: {
                    role,
                    shape: shape === 'preset' ? undefined : shape,
                    blur,
                    colors: {
                        bodyCenter: bodyCenterColor,
                        bodyEdge: bodyEdgeColor,
                        eye: eyeColor,
                        pupil: pupilColor,
                    },
                },
            }}
        />
    ),
};
