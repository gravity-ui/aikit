import {render, screen} from '@testing-library/react';

import {MarkdownRenderer} from '../../components/atoms/MarkdownRenderer';
import {UserMessage as DefaultUserMessage} from '../../components/organisms/UserMessage';
import {McpToolRenderer} from '../../components/pages/AIStudioChat/McpToolRenderer';
import {
    AssistantMessage,
    MarkdownProvider,
    type MarkdownRendererProps,
    ThinkingMessage,
    ThinkingMessageGroup,
    UserMessage,
} from '../../index';
import {MarkdownContent} from '../MarkdownContent';
import {DiplodocProvider} from '../diplodoc';

jest.mock('../../components/atoms/MarkdownRenderer', () => ({
    MarkdownRenderer: jest.fn(({content}: {content: string}) => <div>Built-in: {content}</div>),
}));

jest.mock('uuid', () => ({v4: () => 'test-id'}));

const renderer = jest.fn(({content}: MarkdownRendererProps) => <div>Custom: {content}</div>);

describe('MarkdownProvider', () => {
    beforeEach(() => renderer.mockClear());

    test('routes chat Markdown through the custom renderer', () => {
        render(
            <MarkdownProvider renderer={renderer}>
                <AssistantMessage id="answer" content="Assistant text" />
                <UserMessage content="User text" format="markdown" />
                <ThinkingMessage content="Reasoning text" status="thought" format="markdown" />
                <ThinkingMessageGroup
                    steps={[
                        {id: 'step', type: 'reasoning', status: 'thought', content: 'Step text'},
                    ]}
                    format="markdown"
                    expanded
                />
                <McpToolRenderer
                    part={{
                        type: 'tool',
                        data: {
                            toolName: 'tool',
                            initialExpanded: true,
                            autoCollapseOnSuccess: false,
                            status: 'success',
                            mcpRequest: '{}',
                            mcpResponse: '[]',
                        },
                    }}
                />
            </MarkdownProvider>,
        );

        for (const content of ['Assistant text', 'User text', 'Reasoning text', 'Step text']) {
            expect(screen.getByText(`Custom: ${content}`)).toBeTruthy();
        }
        const contents = renderer.mock.calls.map(([props]) => props.content);
        expect(contents).toContain('```json\n{}\n```');
        expect(contents).toContain('```json\n[]\n```');
    });

    test('passes renderer options through and uses the nearest provider', () => {
        const options: MarkdownRendererProps = {
            content: 'Nested',
            className: 'markdown',
            qa: 'content',
            shouldParseIncompleteMarkdown: true,
            openLinksInNewTab: true,
            context: {messageId: 'message'},
            extraProps: {'aria-label': 'answer'},
        };
        const outerRenderer = jest.fn(() => null);
        render(
            <MarkdownProvider renderer={outerRenderer}>
                <MarkdownProvider renderer={renderer}>
                    <MarkdownContent
                        {...options}
                        mdxContext={options.context}
                        transformOptions={{breaks: true}}
                        mdxOptions={{components: {}}}
                    />
                </MarkdownProvider>
            </MarkdownProvider>,
        );
        expect(renderer.mock.calls[0][0]).toEqual(options);
        expect(outerRenderer).not.toHaveBeenCalled();
    });

    test('requires a provider only for Markdown', () => {
        render(<DefaultUserMessage content="Plain text" format="plain" />);
        expect(screen.getByText('Plain text')).toBeTruthy();
        expect(() =>
            render(<DefaultUserMessage content="Needs renderer" format="markdown" />),
        ).toThrow(/MarkdownProvider.*markdown\/diplodoc/);
    });

    test('selects the explicit Diplodoc adapter', () => {
        const options = {
            transformOptions: {breaks: true},
            mermaidOptions: {load: jest.fn()},
            mdxOptions: {components: {}},
            mdxContext: {messageId: 'message'},
        };
        render(
            <DiplodocProvider>
                <AssistantMessage id="answer" content="Default text" {...options} />
            </DiplodocProvider>,
        );
        expect(jest.mocked(MarkdownRenderer).mock.calls[0][0]).toMatchObject(options);
        expect(screen.getByText('Built-in: Default text')).toBeTruthy();
    });

    test('existing component entries respect an explicit provider', () => {
        render(
            <MarkdownProvider renderer={renderer}>
                <DefaultUserMessage content="Override" format="markdown" />
            </MarkdownProvider>,
        );
        expect(screen.getByText('Custom: Override')).toBeTruthy();
        expect(screen.queryByText('Built-in: Override')).toBeNull();
    });
});
