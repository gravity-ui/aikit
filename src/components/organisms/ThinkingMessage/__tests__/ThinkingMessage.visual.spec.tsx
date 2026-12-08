import {expect, test} from '~playwright/core';

import {ThinkingMessageStories} from './helpersPlaywright';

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
        const props = {
            view: 'compact',
            defaultExpanded: false,
            content: 'Evaluating the available resources.',
            expandedTitle: 'Thinking…',
        } as const;
        const component = await mount(
            <ThinkingMessageStories.Playground {...props} title="Checking resource permissions" />,
        );
        const reasoning = component.getByText(props.content);
        const collapsedToggle = component.getByRole('button', {
            name: 'Checking resource permissions',
        });

        await expect(reasoning).toBeHidden();
        await collapsedToggle.click();

        const expandedToggle = component.getByRole('button', {name: props.expandedTitle});
        await expect(expandedToggle).toHaveText(props.expandedTitle);
        await expect(expandedToggle).toHaveAttribute('aria-expanded', 'true');
        await expect(reasoning).toBeVisible();

        const latestProgress = 'Checking resource availability';
        await component.update(
            <ThinkingMessageStories.Playground {...props} title={latestProgress} />,
        );
        await expect(expandedToggle).toBeVisible();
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
