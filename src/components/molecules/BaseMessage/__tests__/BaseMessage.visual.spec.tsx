import {expect, test} from '~playwright/core';

import {BaseMessageStories} from './helpersPlaywright';

test.describe('BaseMessage', {tag: '@BaseMessage'}, () => {
    test('should render different type of messages', async ({mount, expectScreenshot}) => {
        await mount(<BaseMessageStories.Variant />);

        await expectScreenshot();
    });

    test('should not render buttons when showActionsOnHover is true', async ({
        mount,
        expectScreenshot,
    }) => {
        await mount(<BaseMessageStories.ShowActionsOnHover />);

        await expectScreenshot();
    });

    test('should render timestamp', async ({mount, expectScreenshot}) => {
        await mount(<BaseMessageStories.ShowTimestamp />);

        await expectScreenshot();
    });

    test('should reveal message actions on keyboard focus and activate them', async ({
        mount,
        page,
    }) => {
        const activated: string[] = [];
        await mount(
            <>
                <button>Before</button>
                <BaseMessageStories.Playground
                    showActionsOnHover
                    actions={['copy', 'like', 'dislike'].map((actionType) => ({
                        actionType,
                        onClick: () => activated.push(actionType),
                    }))}
                />
                <button>After</button>
            </>,
        );

        const footer = page.locator('.g-aikit-base-message__actions');
        await page.getByRole('button', {name: 'Before'}).focus();
        await expect(footer).toHaveCSS('opacity', '0');
        for (const name of ['Copy', 'Like', 'Dislike']) {
            await page.keyboard.press('Tab');
            await expect(page.getByRole('button', {name, exact: true})).toBeFocused();
            await expect(footer).toHaveCSS('opacity', '1');
            await page.keyboard.press('Enter');
        }
        await page.keyboard.press('Tab');
        await expect(page.getByRole('button', {name: 'After'})).toBeFocused();
        await expect(footer).toHaveCSS('opacity', '0');
        expect(activated).toEqual(['copy', 'like', 'dislike']);
    });

    test('should preserve a custom icon name on hover and keyboard focus', async ({
        mount,
        page,
    }) => {
        await mount(
            <>
                <button>Before</button>
                <BaseMessageStories.Playground
                    actions={[
                        {
                            actionType: 'copy',
                            icon: <span role="img" aria-label="Copy code snippet" />,
                        },
                    ]}
                />
            </>,
        );

        const before = page.getByRole('button', {name: 'Before'});
        const copy = page.getByRole('button').filter({has: page.getByRole('img')});
        const tooltip = page.getByText('Copy', {exact: true});
        await expect(tooltip).toBeHidden();
        await expect(copy).toHaveAccessibleName('Copy code snippet');
        await copy.hover();
        await expect(tooltip).toBeVisible();
        await expect(copy).toHaveAccessibleName('Copy code snippet');

        await before.hover();
        await expect(tooltip).toBeHidden();
        await before.focus();
        await page.keyboard.press('Tab');
        await expect(copy).toBeFocused();
        await expect(tooltip).toBeVisible();
        await expect(copy).toHaveAccessibleName('Copy code snippet');
    });

    test('should keep custom action labels when a tooltip opens', async ({mount, page}) => {
        await mount(
            <>
                <span id="rating-label">Rate this answer</span>
                <BaseMessageStories.Playground
                    actions={[
                        {actionType: 'like', children: <span>Helpful</span>},
                        {actionType: 'custom', label: 'Archive', children: <svg aria-hidden />},

                        {
                            actionType: 'dislike',
                            'aria-label': 'Rate',
                            'aria-labelledby': 'rating-label',
                        },
                    ]}
                />
            </>,
        );

        await expect(page.getByRole('button', {name: 'Archive'})).toBeVisible();
        const helpful = page.getByRole('button', {name: 'Helpful'});
        await helpful.hover();
        await expect(page.getByText('Like', {exact: true})).toBeVisible();
        await expect(helpful).toHaveAccessibleName('Helpful');

        const rate = page.getByRole('button', {name: 'Rate this answer'});
        await rate.hover();
        await expect(page.getByText('Dislike', {exact: true})).toBeVisible();
        await expect(rate).toHaveAccessibleName('Rate this answer');
    });
});
