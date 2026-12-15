import {useState} from 'react';

import {Xmark} from '@gravity-ui/icons';
import {Icon, Switch} from '@gravity-ui/uikit';
import type {Meta, StoryObj} from '@storybook/react-webpack5';

import {ContentWrapper} from '../../../../demo/ContentWrapper';
import {StoryPlayground} from '../../../../demo/StoryPlayground/StoryPlayground';
import {SwapArea} from '../../../../demo/SwapArea';
import type {ChatStatus} from '../../../../types/chat';
import type {TSubmitData} from '../../../../types/messages';
import {ActionButton} from '../../../atoms/ActionButton';
import {PromptInput} from '../PromptInput';

import {CommandsAndContextExample} from './CommandsAndContextExample';
import MDXDocs from './Docs.mdx';

export default {
    title: 'organisms/PromptInput',
    component: PromptInput,
    parameters: {
        docs: {
            page: MDXDocs,
        },
    },
} as Meta;

type Story = StoryObj<typeof PromptInput>;

const defaultDecorators = [
    (Story) => (
        <ContentWrapper width="450px">
            <Story />
        </ContentWrapper>
    ),
] satisfies Story['decorators'];

const handleSend = async (data: TSubmitData) => {
    // eslint-disable-next-line no-console
    console.log('Sending:', data);
    await new Promise((resolve) => setTimeout(resolve, 1000));
};

const handleCancel = async () => {
    // eslint-disable-next-line no-console
    console.log('Cancelling');
};

export const Playground: Story = {
    args: {
        view: 'simple',
        onSend: handleSend,
        onCancel: handleCancel,
        bodyProps: {
            placeholder: 'Plan, code, build and test anything',
        },
        footerProps: {
            showAttachment: true,
            showMicrophone: true,
        },
    },
    decorators: defaultDecorators,
};

export const FullView: Story = {
    args: {
        view: 'full',
        onSend: handleSend,
        bodyProps: {
            placeholder: 'Plan, code, build and test anything',
        },
        headerProps: {
            showContextIndicator: true,
            contextIndicatorProps: {
                type: 'percent',
                usedContext: 24,
            },
        },
        footerProps: {
            showSettings: true,
            showAttachment: true,
            showMicrophone: true,
            // eslint-disable-next-line no-console
            onSettingsClick: () => console.log('Settings clicked'),
            // eslint-disable-next-line no-console
            onAttachmentClick: () => console.log('Attachment clicked'),
            // eslint-disable-next-line no-console
            onMicrophoneClick: () => console.log('Microphone clicked'),
        },
    },
    decorators: defaultDecorators,
};

export const WithSuggestions: Story = {
    args: {
        view: 'simple',
        onSend: handleSend,
        bodyProps: {
            placeholder: 'Plan, code, build and test anything',
        },
        suggestionsProps: {
            showSuggestions: true,
            suggestions: [
                {title: 'Write a Python function', view: 'action'},
                {title: 'Explain this code'},
            ],
            // eslint-disable-next-line no-console
            onSuggestionClick: (suggestion) => console.log('Suggestion clicked:', suggestion),
        },
    },
    decorators: defaultDecorators,
};

export const WithSuggestionIdCallback: Story = {
    render: () => {
        const [clickedSuggestion, setClickedSuggestion] = useState('');

        return (
            <>
                <div data-qa="suggestion-click">{clickedSuggestion}</div>
                <PromptInput
                    view="simple"
                    onSend={handleSend}
                    bodyProps={{
                        placeholder: 'Plan, code, build and test anything',
                    }}
                    suggestionsProps={{
                        showSuggestions: true,
                        suggestions: [
                            {
                                id: 'approve',
                                title: 'Yes',
                                view: 'action',
                                data: {reason: 'confirmed'},
                            },
                            {id: 'reject', title: 'No'},
                        ],
                        onSuggestionClick: (content, id, data) => {
                            const reason = data?.reason;
                            setClickedSuggestion(
                                `${content}:${id}:${typeof reason === 'string' ? reason : ''}`,
                            );
                        },
                    }}
                />
            </>
        );
    },
    decorators: defaultDecorators,
};

export const WithSuggestionsAndTitle: Story = {
    args: {
        view: 'simple',
        onSend: handleSend,
        bodyProps: {
            placeholder: 'Plan, code, build and test anything',
        },
        suggestionsProps: {
            showSuggestions: true,
            suggestTitle: 'Try these prompts:',
            suggestions: [
                {title: 'Write a Python function', view: 'action'},
                {title: 'Explain this code'},
                {title: 'Debug my code'},
            ],
            // eslint-disable-next-line no-console
            onSuggestionClick: (suggestion) => console.log('Suggestion clicked:', suggestion),
        },
    },
    decorators: defaultDecorators,
};

export const WithContextIndicator: Story = {
    args: {
        view: 'full',
        onSend: handleSend,
        bodyProps: {
            placeholder: 'Plan, code, build and test anything',
        },
        headerProps: {
            showContextIndicator: true,
            contextIndicatorProps: {
                type: 'percent',
                usedContext: 24,
            },
        },
    },
    decorators: defaultDecorators,
};

export const WithCustomTopContent: Story = {
    args: {
        view: 'full',
        onSend: handleSend,
        bodyProps: {
            placeholder: 'Plan, code, build and test anything',
        },
        headerProps: {
            topContent: <SwapArea />,
        },
    },
    decorators: defaultDecorators,
};

export const WithCustomBottomContent: Story = {
    args: {
        view: 'full',
        onSend: handleSend,
        bodyProps: {
            placeholder: 'Plan, code, build and test anything',
        },
        footerProps: {
            bottomContent: <SwapArea />,
        },
    },
    decorators: defaultDecorators,
};

export const WithCustomizedFooter: Story = {
    args: {
        view: 'full',
        initialValue: 'Ready to send',
        onSend: handleSend,
        footerProps: {
            className: 'custom-footer',
            contentClassName: 'custom-footer-content',
            buttonSize: 'l',
            bottomContent: <span>Custom footer content that can shrink without overlap</span>,
            submitButtonProps: {
                className: 'custom-submit',
                tooltipSend: 'Send custom prompt',
                qa: 'custom-submit',
            },
        },
    },
    decorators: defaultDecorators,
};

export const WithTopPanel: Story = {
    args: {
        view: 'simple',
        onSend: handleSend,
        bodyProps: {
            placeholder: 'Plan, code, build and test anything',
        },
        topPanel: {
            isOpen: true,
            children: <SwapArea />,
        },
    },
    decorators: defaultDecorators,
};

export const WithBottomPanel: Story = {
    args: {
        view: 'simple',
        onSend: handleSend,
        bodyProps: {
            placeholder: 'Plan, code, build and test anything',
        },
        bottomPanel: {
            isOpen: true,
            children: <SwapArea />,
        },
    },
    decorators: defaultDecorators,
};

export const WithBothPanels: Story = {
    args: {
        view: 'full',
        onSend: handleSend,
        bodyProps: {
            placeholder: 'Plan, code, build and test anything',
        },
        headerProps: {
            showContextIndicator: true,
            contextIndicatorProps: {
                type: 'percent',
                usedContext: 24,
            },
        },
        topPanel: {
            isOpen: true,
            children: <SwapArea />,
        },
        bottomPanel: {
            isOpen: true,
            children: <SwapArea />,
        },
    },
    decorators: defaultDecorators,
};

const PanelExample = ({onClose}: {onClose: () => void}) => {
    return (
        <>
            <SwapArea />

            <ActionButton view="flat" size="m" onClick={onClose}>
                <Icon data={Xmark} size={16} />
            </ActionButton>
        </>
    );
};

export const WithPanelToggle: Story = {
    render: () => {
        const [isTopPanelOpen, setIsTopPanelOpen] = useState(false);
        const [isBottomPanelOpen, setIsBottomPanelOpen] = useState(false);

        return (
            <div style={{display: 'flex', flexDirection: 'column', gap: '16px'}}>
                <div style={{display: 'flex', gap: '8px'}}>
                    <ActionButton
                        view="action"
                        size="m"
                        onClick={() => setIsTopPanelOpen((prev) => !prev)}
                    >
                        Toggle Top Panel
                    </ActionButton>
                    <ActionButton
                        view="action"
                        size="m"
                        onClick={() => setIsBottomPanelOpen((prev) => !prev)}
                    >
                        Toggle Bottom Panel
                    </ActionButton>
                </div>
                <PromptInput
                    view="full"
                    onSend={handleSend}
                    bodyProps={{
                        placeholder: 'Plan, code, build and test anything',
                    }}
                    topPanel={{
                        isOpen: isTopPanelOpen,
                        children: <PanelExample onClose={() => setIsTopPanelOpen(false)} />,
                    }}
                    bottomPanel={{
                        isOpen: isBottomPanelOpen,
                        children: <PanelExample onClose={() => setIsBottomPanelOpen(false)} />,
                    }}
                />
            </div>
        );
    },
    decorators: defaultDecorators,
};

export const Disabled: Story = {
    args: {
        view: 'simple',
        onSend: handleSend,
        disabled: true,
        bodyProps: {
            placeholder: 'Plan, code, build and test anything',
        },
    },
    decorators: defaultDecorators,
};

export const Streaming: Story = {
    render: (args) => {
        const [status, setStatus] = useState<ChatStatus>('ready');

        const handleSendWithStreaming = async (data: TSubmitData) => {
            // eslint-disable-next-line no-console
            console.log('Sending:', data);
            setStatus('streaming');
            await new Promise((resolve) => setTimeout(resolve, 3000));
            setStatus('ready');
        };

        const customHandleCancel = async () => {
            // eslint-disable-next-line no-console
            console.log('Cancelling');
            setStatus('ready');
        };

        return (
            <PromptInput
                {...args}
                view="full"
                onSend={handleSendWithStreaming}
                onCancel={customHandleCancel}
                status={status}
                bodyProps={{
                    placeholder: 'Plan, code, build and test anything',
                }}
                footerProps={{
                    showSettings: true,
                    showAttachment: true,
                    showMicrophone: true,
                }}
            />
        );
    },
    decorators: defaultDecorators,
};

export const ComplexExample: Story = {
    render: (args) => {
        const [status, setStatus] = useState<ChatStatus>('ready');

        const handleSendComplex = async (data: TSubmitData) => {
            // eslint-disable-next-line no-console
            console.log('Sending:', data);
            setStatus('streaming');
            await new Promise((resolve) => setTimeout(resolve, 2000));
            setStatus('ready');
        };

        const customHandleCancel = async () => {
            // eslint-disable-next-line no-console
            console.log('Cancelling');
            setStatus('ready');
        };

        return (
            <PromptInput
                {...args}
                view="full"
                onSend={handleSendComplex}
                onCancel={customHandleCancel}
                status={status}
                bodyProps={{
                    placeholder: 'Plan, code, build and test anything',
                }}
                headerProps={{
                    showContextIndicator: true,
                    contextIndicatorProps: {
                        type: 'percent',
                        usedContext: 24,
                    },
                }}
                footerProps={{
                    showSettings: true,
                    showAttachment: true,
                    showMicrophone: true,
                    // eslint-disable-next-line no-console
                    onSettingsClick: () => console.log('Settings'),
                    // eslint-disable-next-line no-console
                    onAttachmentClick: () => console.log('Attachment'),
                    // eslint-disable-next-line no-console
                    onMicrophoneClick: () => console.log('Microphone'),
                }}
                suggestionsProps={{
                    showSuggestions: status !== 'streaming',
                    suggestions: [{title: 'Yes', view: 'action'}, {title: 'No'}],
                }}
            />
        );
    },
    decorators: defaultDecorators,
};

/** Complete application integration with request inspection and failure controls. */
export const CommandsAndContext: Story = {
    render: () => <CommandsAndContextExample />,
    parameters: {layout: 'fullscreen'},
};

export const CommandsSimple: Story = {
    args: {
        view: 'simple',
        onSend: handleSend,
        commands: {
            sources: [
                {
                    id: 'commands',
                    title: 'Commands',
                    trigger: '/',
                    buttonLabel: 'Commands',
                    items: [
                        {
                            id: 'explain',
                            title: 'Explain',
                            description: 'Add instructions to the request',
                            data: {mode: 'explain'},
                        },
                    ],
                },
            ],
        },
    },
    decorators: defaultDecorators,
};

export const InlineContext: Story = {
    parameters: {layout: 'fullscreen'},
    args: {
        view: 'full',
        bodyProps: {placeholder: 'Type @ to reference a document'},
        commands: {
            sources: [
                {
                    id: 'documents',
                    title: 'Documents',
                    trigger: '@',
                    selectionPlacement: 'inline',
                    items: [
                        {
                            id: 'architecture',
                            title: 'Architecture overview',
                            data: {documentId: 'doc-101'},
                        },
                        {id: 'release', title: 'Release checklist', data: {documentId: 'doc-102'}},
                    ],
                },
            ],
        },
    },
    render: (args) => {
        const [cancelSend, setCancelSend] = useState(false);
        const [view, setView] = useState(args.view);
        const [submission, setSubmission] = useState<TSubmitData>();
        return (
            <StoryPlayground
                previewStyle={{width: '480px'}}
                controls={
                    <>
                        <Switch checked={cancelSend} onUpdate={setCancelSend}>
                            Cancel sending
                        </Switch>
                        <Switch
                            checked={view === 'simple'}
                            onUpdate={(simple) => setView(simple ? 'simple' : 'full')}
                        >
                            Simple input
                        </Switch>
                    </>
                }
            >
                <PromptInput
                    {...args}
                    view={view}
                    onSend={async (message) => {
                        setSubmission(message);
                        return cancelSend ? false : undefined;
                    }}
                />
                {submission && (
                    <pre data-qa="inline-context-submission">
                        {JSON.stringify(submission, null, 2)}
                    </pre>
                )}
            </StoryPlayground>
        );
    },
};
