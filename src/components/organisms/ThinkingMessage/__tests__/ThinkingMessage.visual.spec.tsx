import {expect, test} from '~playwright/core';

import {StreamingThinkingMessage, ThinkingMessageStories} from './helpersPlaywright';

test.describe('ThinkingMessage', {tag: '@ThinkingMessage'}, () => {
    test('should render playground', async ({mount, expectScreenshot}) => {
        await mount(<ThinkingMessageStories.Playground />);

        await expectScreenshot();
    });

    test('should render thinking state', async ({mount, expectScreenshot}) => {
        await mount(<ThinkingMessageStories.ThinkingState />);

        await expectScreenshot();
    });

    test('should render thought state', async ({mount, expectScreenshot}) => {
        await mount(<ThinkingMessageStories.ThoughtState />);

        await expectScreenshot();
    });

    test('should render single content', async ({mount, expectScreenshot}) => {
        await mount(<ThinkingMessageStories.SingleContent />);

        await expectScreenshot();
    });

    test('should render with markdown', async ({mount, expectScreenshot}) => {
        await mount(<ThinkingMessageStories.WithMarkdown />);

        await expectScreenshot();
    });

    test('should render collapsed', async ({mount, expectScreenshot}) => {
        await mount(<ThinkingMessageStories.Collapsed />);

        await expectScreenshot();
    });

    test('should show a stable expanded title and restore the latest progress on collapse', async ({
        mount,
    }) => {
        const title = 'Checking resource permissions';
        const expandedTitle = 'Thinking…';
        const latestProgress = 'Checking resource availability';
        const content = 'Evaluating the available resources.';
        const component = await mount(
            <StreamingThinkingMessage
                view="compact"
                status="thinking"
                defaultExpanded={false}
                content={content}
                title={title}
                expandedTitle={expandedTitle}
                nextTitle={latestProgress}
            />,
        );
        const reasoning = component.getByText(content);
        const collapsedToggle = component.getByRole('button', {name: title});

        await expect(reasoning).toBeHidden();
        await collapsedToggle.click();

        const expandedToggle = component.getByRole('button', {name: expandedTitle});
        await expect(expandedToggle).toHaveText(expandedTitle);
        await expect(expandedToggle).toHaveAttribute('aria-expanded', 'true');
        await expect(reasoning).toBeVisible();

        await component.getByRole('button', {name: 'Update progress'}).click();
        await expect(expandedToggle).toBeVisible();
        await expect(reasoning).toBeVisible();
        await expandedToggle.click();

        const updatedToggle = component.getByRole('button', {name: latestProgress});
        await expect(updatedToggle).toHaveText(latestProgress);
        await expect(updatedToggle).toHaveAttribute('aria-expanded', 'false');
        await expect(reasoning).toBeHidden();
    });

    test('should render without loader', async ({mount, expectScreenshot}) => {
        await mount(<ThinkingMessageStories.WithoutLoader />);

        await expectScreenshot();
    });

    test('should render with copy action', async ({mount, expectScreenshot}) => {
        await mount(<ThinkingMessageStories.WithCopyAction />);

        await expectScreenshot();
    });

    test('should render with enabled copy', async ({mount, expectScreenshot}) => {
        await mount(<ThinkingMessageStories.WithEnabledCopy />);

        await expectScreenshot();
    });

    test('should show copy only when thought', async ({mount, expectScreenshot}) => {
        await mount(<ThinkingMessageStories.CopyOnlyWhenThought />);

        await expectScreenshot();
    });

    test('should render with custom style', async ({mount, expectScreenshot}) => {
        await mount(<ThinkingMessageStories.WithCustomStyle />);

        await expectScreenshot();
    });
});
