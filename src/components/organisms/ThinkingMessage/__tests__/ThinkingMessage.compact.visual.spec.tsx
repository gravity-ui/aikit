import {expect, test} from '~playwright/core';

import {ThinkingMessageStories} from './helpersPlaywright';

test.describe('ThinkingMessage compact titles', {tag: '@ThinkingMessage'}, () => {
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
        await expect(toggles.last()).toHaveAccessibleDescription(title);
        // The previous tooltip can still be closing during the focus transition.
        await expect(tooltip).toHaveText([title]);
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
