import {expect, test} from '~playwright/core';

import {ChatContainerStories} from './helpersPlaywright';

import {peerDependencies} from '../../../../../package.json';

test.describe('Resizable history', {tag: '@ChatContainer'}, () => {
    test('shows the resized sidebar and focused divider', async ({
        mount,
        page,
        expectScreenshot,
    }) => {
        await page.setViewportSize({width: 1250, height: 800});
        const example = await mount(<ChatContainerStories.ResizableHistory />);
        const divider = example.getByRole('separator', {name: 'Resize chat history'});
        await divider.press('End');
        await expect(divider).toHaveAttribute('aria-valuenow', '480');
        await expectScreenshot({
            component: example.locator('.g-aikit-chat-container'),
            // The UIKit 7 history list has different top padding on release/v2.
            nameSuffix: peerDependencies['@gravity-ui/uikit'].startsWith('^7.')
                ? 'uikit7'
                : undefined,
        });
    });

    test('persists a drag back to the constrained starting width', async ({mount, page}) => {
        await page.setViewportSize({width: 1000, height: 800});
        const example = await mount(<ChatContainerStories.ResizableHistory />);
        const divider = page.getByRole('separator', {name: 'Resize chat history'});
        await divider.press('End');
        await page.keyboard.press('ArrowLeft');
        await expect(divider).toHaveAttribute('aria-valuenow', '472');
        await page.setViewportSize({width: 720, height: 800});
        await expect(divider).toHaveAttribute('aria-valuenow', '240');
        await divider.hover();
        const x = await divider.evaluate(
            (element) => element.getBoundingClientRect().left + element.clientWidth / 2,
        );
        await page.mouse.down();
        await page.mouse.move(x - 24, 200);
        await expect(divider).toHaveAttribute('aria-valuenow', '216');
        await page.mouse.move(x, 200);
        await page.mouse.up();
        await page.setViewportSize({width: 1000, height: 800});
        await expect(divider).toHaveAttribute('aria-valuenow', '240');
        await example.unmount();
        await mount(<ChatContainerStories.ResizableHistory />);
        await expect(divider).toHaveAttribute('aria-valuenow', '240');
    });

    test('redistributes the available width and remembers a drag across remounts', async ({
        mount,
        page,
    }) => {
        await page.setViewportSize({width: 1250, height: 800});
        const example = await mount(<ChatContainerStories.ResizableHistory />);
        const divider = example.getByRole('separator', {name: 'Resize chat history'});
        const history = page.getByRole('complementary', {name: 'Chat history'});
        const container = example.locator('.g-aikit-chat-container');
        const view = example.locator('.g-aikit-chat-container__view:visible');
        await expect(history).toHaveCSS('width', '240px');
        const total = await container.evaluate((element) => element.clientWidth);
        await divider.hover();
        await page.mouse.down();
        await page.mouse.move(
            await divider.evaluate(
                (element) => element.getBoundingClientRect().left + element.clientWidth / 2 + 60,
            ),
            200,
        );
        await page.mouse.up();
        await expect(history).toHaveCSS('width', '300px');
        await expect(view).toHaveCSS('width', total - 300 + 'px');
        expect(await container.evaluate((element) => element.clientWidth)).toBe(total);

        await example.unmount();
        await mount(<ChatContainerStories.ResizableHistory />);
        await expect(history).toHaveCSS('width', '300px');
    });

    test('limits keyboard changes and restores the preferred width after layout changes', async ({
        mount,
        page,
    }) => {
        await page.setViewportSize({width: 1250, height: 800});
        const example = await mount(<ChatContainerStories.ResizableHistory />);
        const divider = example.getByRole('separator', {name: 'Resize chat history'});
        const container = example.locator('.g-aikit-chat-container');
        const resize = (width: number) =>
            container.evaluate((element, value) => {
                element.style.setProperty('width', value + 'px');
            }, width);
        await resize(1000);
        await divider.press('Home');
        await expect(divider).toHaveAttribute('aria-valuenow', '216');
        await divider.press('ArrowRight');
        await expect(divider).toHaveAttribute('aria-valuenow', '224');
        await divider.press('End');
        await expect(divider).toHaveAttribute('aria-valuenow', '480');
        await divider.press('ArrowLeft');
        await resize(720);
        await expect(divider).toHaveAttribute('aria-valuenow', '240');
        await expect(divider).toBeFocused();
        await resize(719);
        await expect(divider).toHaveCount(0);
        await expect(example.locator('[data-qa="header-action-history"]')).toBeFocused();
        await page.keyboard.press('Enter');
        await expect(page.locator('.g-aikit-history__list')).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(page.locator('.g-aikit-history__list')).toBeHidden();
        await resize(1000);
        await expect(divider).toHaveAttribute('aria-valuenow', '472');
        await example.getByRole('button', {name: 'Close chat history'}).click();
        await expect(divider).toHaveCount(0);
    });

    test('keeps the configured width until the owner updates it', async ({mount, page}) => {
        await page.setViewportSize({width: 1250, height: 800});
        const changes: number[] = [];
        const example = await mount(
            <ChatContainerStories.AdaptiveEmptyHistory
                historySidebarResize={{width: 270, onWidthChange: (value) => changes.push(value)}}
            />,
        );
        const divider = example.getByRole('separator', {name: 'Resize chat history'});
        await divider.press('ArrowRight');
        await expect.poll(() => changes).toEqual([278]);
        await expect(divider).toHaveAttribute('aria-valuenow', '270');
        await example.update(<ChatContainerStories.AdaptiveEmptyHistory />);
        await expect(divider).toHaveCount(0);
        await expect(example.getByRole('complementary', {name: 'Chat history'})).toHaveCSS(
            'width',
            '240px',
        );
    });
});
