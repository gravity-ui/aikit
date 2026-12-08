import {Meta, StoryFn, StoryObj} from '@storybook/react-webpack5';

import {ThinkingMessage, type ThinkingMessageProps} from '..';
import {ContentWrapper} from '../../../../demo/ContentWrapper';
import {Showcase} from '../../../../demo/Showcase';
import {ShowcaseItem} from '../../../../demo/ShowcaseItem';
import type {ThinkingMessageContentData} from '../../../../types/messages';

import MDXDocs from './Docs.mdx';

export default {
    title: 'organisms/ThinkingMessage',
    component: ThinkingMessage,
    parameters: {
        docs: {
            page: MDXDocs,
        },
    },
    argTypes: {
        content: {
            control: 'object',
            description: 'Thinking message content',
        },
        status: {
            control: 'select',
            options: ['thinking', 'thought'],
            description: 'Thinking status',
        },
        defaultExpanded: {
            control: 'boolean',
            description: 'Initial expanded state',
        },
        showStatusIndicator: {
            control: 'boolean',
            description: 'Show loader when status is "thinking"',
        },
        format: {
            control: 'select',
            options: ['plain', 'markdown'],
            description: 'How thinking content strings are rendered',
        },
        className: {
            control: 'text',
            description: 'Class name',
        },
        qa: {
            control: 'text',
            description: 'QA attribute',
        },
        style: {
            control: 'object',
            description: 'Style',
        },
        onCopyClick: {
            action: 'copy clicked',
            description: 'Copy button click handler (custom logic)',
        },
        enabledCopy: {
            control: 'boolean',
            description: 'Enable default copy functionality',
        },
    },
} as Meta;

type Story = StoryObj<typeof ThinkingMessage>;

const defaultDecorators = [
    (Story) => (
        <Showcase>
            <Story />
        </Showcase>
    ),
] satisfies Story['decorators'];

const thinkingData: ThinkingMessageContentData = {
    content: [
        'Lore ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.',
        'Lore ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.',
    ],
    status: 'thinking',
};

const thoughtData: ThinkingMessageContentData = {
    content: [
        'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.',
        'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.',
        'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.',
    ],
    status: 'thought',
};

const markdownData: ThinkingMessageContentData = {
    content: [
        '**Bold**, *italic*, and ~~strikethrough~~',
        'Link: [Open documentation](https://example.com)',
        'Inline code: `console.log("Hello, World!");`',
        'Unordered list:\n- Alpha\n- Beta\n- Gamma',
        'Ordered list:\n1. First\n2. Second\n3. Third',
    ],
    status: 'thought',
};

export const Playground: StoryFn<ThinkingMessageProps> = (args) => (
    <ContentWrapper width="600px">
        <ThinkingMessage {...args} />
    </ContentWrapper>
);
Playground.args = {
    ...thinkingData,
    defaultExpanded: true,
    showStatusIndicator: true,
};

export const ThinkingState: StoryObj<ThinkingMessageProps> = {
    render: () => (
        <ShowcaseItem title="Thinking State (with loader)">
            <ContentWrapper width="600px">
                <ThinkingMessage
                    {...thinkingData}
                    defaultExpanded={true}
                    showStatusIndicator={true}
                />
            </ContentWrapper>
        </ShowcaseItem>
    ),
    decorators: defaultDecorators,
};

export const ThoughtState: StoryObj<ThinkingMessageProps> = {
    render: () => (
        <ShowcaseItem title="Thought State (completed)">
            <ContentWrapper width="600px">
                <ThinkingMessage
                    {...thoughtData}
                    defaultExpanded={true}
                    showStatusIndicator={true}
                />
            </ContentWrapper>
        </ShowcaseItem>
    ),
    decorators: defaultDecorators,
};

export const SingleContent: StoryObj<ThinkingMessageProps> = {
    render: () => (
        <ShowcaseItem title="Single Content String">
            <ContentWrapper width="600px">
                <ThinkingMessage
                    content="Processing your request and analyzing possible solutions."
                    status="thinking"
                    defaultExpanded={true}
                />
            </ContentWrapper>
        </ShowcaseItem>
    ),
    decorators: defaultDecorators,
};

export const WithMarkdown: StoryObj<ThinkingMessageProps> = {
    render: () => (
        <ShowcaseItem title="With Markdown Content">
            <ContentWrapper width="600px">
                <ThinkingMessage
                    {...markdownData}
                    defaultExpanded={true}
                    showStatusIndicator={false}
                    format="markdown"
                />
            </ContentWrapper>
        </ShowcaseItem>
    ),
    decorators: defaultDecorators,
};

export const Collapsed: StoryObj<ThinkingMessageProps> = {
    render: () => (
        <ShowcaseItem title="Collapsed Initially">
            <ContentWrapper width="600px">
                <ThinkingMessage {...thoughtData} defaultExpanded={false} />
            </ContentWrapper>
        </ShowcaseItem>
    ),
    decorators: defaultDecorators,
};

export const WithoutLoader: StoryObj<ThinkingMessageProps> = {
    render: () => (
        <ShowcaseItem title="Without Loader (showStatusIndicator=false)">
            <ContentWrapper width="600px">
                <ThinkingMessage
                    {...thinkingData}
                    defaultExpanded={true}
                    showStatusIndicator={false}
                />
            </ContentWrapper>
        </ShowcaseItem>
    ),
    decorators: defaultDecorators,
};

export const WithCopyAction: StoryObj<ThinkingMessageProps> = {
    render: () => (
        <ShowcaseItem title="With Copy Action (Custom Handler)">
            <ContentWrapper width="600px">
                <ThinkingMessage
                    {...thoughtData}
                    defaultExpanded={true}
                    onCopyClick={() => alert('Custom copy handler called!')}
                />
            </ContentWrapper>
        </ShowcaseItem>
    ),
    decorators: defaultDecorators,
};

export const WithEnabledCopy: StoryObj<ThinkingMessageProps> = {
    render: () => (
        <ShowcaseItem title="With Enabled Copy (Default Logic)">
            <ContentWrapper width="600px">
                <ThinkingMessage {...thoughtData} defaultExpanded={true} enabledCopy={true} />
            </ContentWrapper>
        </ShowcaseItem>
    ),
    decorators: defaultDecorators,
};

export const CopyOnlyWhenThought: StoryObj<ThinkingMessageProps> = {
    render: () => (
        <>
            <ShowcaseItem title="Thinking Status - No Copy Button">
                <ContentWrapper width="600px">
                    <ThinkingMessage {...thinkingData} defaultExpanded={true} enabledCopy={true} />
                </ContentWrapper>
            </ShowcaseItem>
            <ShowcaseItem title="Thought Status - With Copy Button">
                <ContentWrapper width="600px">
                    <ThinkingMessage {...thoughtData} defaultExpanded={true} enabledCopy={true} />
                </ContentWrapper>
            </ShowcaseItem>
        </>
    ),
    decorators: defaultDecorators,
};

export const WithCustomStyle: StoryObj<ThinkingMessageProps> = {
    render: (args) => (
        <ShowcaseItem title="With Custom Style">
            <ContentWrapper width="600px">
                <ThinkingMessage {...args} />
            </ContentWrapper>
        </ShowcaseItem>
    ),
    decorators: defaultDecorators,
};

WithCustomStyle.args = {
    ...thoughtData,
    defaultExpanded: true,
    style: {
        '--g-color-text-complementary': '#00aa00',
        '--g-color-line-generic': '#ff6b35',
        '--g-text-body-1-font-size': '16px',
        '--g-text-body-font-weight': '500',
        '--g-text-body-1-line-height': '18px',
    },
    onCopyClick: undefined,
};

export const Compact: StoryObj<typeof ThinkingMessage> = {
    render: (args) => <ThinkingMessage {...args} />,
    args: {...Playground.args, view: 'compact'},
};

export const CompactStates: StoryObj<typeof ThinkingMessage> = {
    args: {
        title: 'Inspecting an unusually long implementation name before editing its pagination boundary',
        content: 'Full reasoning remains independently readable.',
        truncateTitle: true,
    },
    render: ({title, content, truncateTitle}) => (
        <div style={{width: 320, maxWidth: '100%'}}>
            {(['thinking', 'thought'] as const).map((status) => (
                <ThinkingMessage
                    key={status}
                    {...Playground.args}
                    view="compact"
                    status={status}
                    defaultExpanded={false}
                    title={title}
                    truncateTitle={truncateTitle}
                    secondaryText="Repository context"
                    content={content}
                />
            ))}
        </div>
    ),
};
