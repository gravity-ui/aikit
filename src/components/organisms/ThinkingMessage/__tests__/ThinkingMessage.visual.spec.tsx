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

    test('should truncate compact titles while preserving the full toggle name and reasoning', async ({
        mount,
        page,
    }) => {
        const title =
            'Inspecting an unusually long implementation name before editing its pagination boundary';
        const content = 'Full reasoning remains independently readable.';
        const component = await mount(
            <ThinkingMessageStories.CompactStates
                title={title}
                content={content}
                truncateTitle={false}
            />,
        );
        const toggles = component.getByRole('button', {name: title, exact: true});
        const tooltip = page.getByRole('tooltip');
        await expect(toggles).toHaveCount(2);
        for (const toggle of await toggles.all()) {
            await expect(toggle.getByText(title)).toHaveCSS('white-space', 'normal');
        }

        await component.update(
            <ThinkingMessageStories.CompactStates
                title="Inspecting"
                content={content}
                truncateTitle
            />,
        );
        const shortToggles = component.getByRole('button', {name: 'Inspecting', exact: true});
        await expect(shortToggles).toHaveCount(2);
        const shortHeights = await shortToggles.evaluateAll((buttons) =>
            buttons.map((button) => button.getBoundingClientRect().height),
        );

        await component.update(
            <ThinkingMessageStories.CompactStates title={title} content={content} truncateTitle />,
        );
        await expect(toggles).toHaveCount(2);
        await toggles.first().hover();
        await expect(tooltip).toHaveText(title);
        await page.mouse.move(0, 0);
        await expect(tooltip).toBeHidden();

        await page.keyboard.press('Tab');
        await page.keyboard.press('Tab');
        await expect(toggles.last()).toBeFocused();
        await expect(tooltip).toHaveText(title);
        await page.keyboard.press('Escape');
        await expect(tooltip).toBeHidden();

        for (const [index, toggle] of (await toggles.all()).entries()) {
            const label = toggle.getByText(title);
            await expect(label).toHaveCSS('white-space', 'nowrap');
            await expect(label).toHaveCSS('text-overflow', 'ellipsis');
            expect(await label.evaluate((node) => node.scrollWidth > node.clientWidth)).toBe(true);
            expect(await toggle.evaluate((node) => node.getBoundingClientRect().height)).toBe(
                shortHeights[index],
            );
            await toggle.press('Enter');
            await expect(toggle).toHaveAttribute('aria-expanded', 'true');
            await expect(component.getByText(content, {exact: true}).nth(index)).toBeVisible();
        }
    });
});
