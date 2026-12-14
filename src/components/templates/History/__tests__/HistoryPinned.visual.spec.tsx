import {expect, test} from '~playwright/core';

import {HistoryStories, LongQuickAccessHistory, PendingPinnedHistory} from './helpersPlaywright';

test.describe('History pinned chats', {tag: '@History'}, () => {
    test('should render controlled pins and reveal actions with keyboard focus', async ({
        mount,
        page,
        expectScreenshot,
    }) => {
        await mount(<HistoryStories.PinnedChats />);
        const row = page.getByRole('listitem').filter({hasText: 'Last message from chat 2'});
        const actions = row.getByRole('button', {name: 'Chat actions'});
        const pin = page.getByRole('menuitem', {name: 'Pin chat', exact: true});
        const unpin = page.getByRole('menuitem', {name: 'Unpin chat'});
        const remove = page.getByRole('menuitem', {name: 'Delete chat'});
        await expect(page.getByRole('dialog', {name: 'Chat history'})).toBeFocused();
        await expect(actions).toHaveCSS('opacity', '0');
        await expectScreenshot({component: page});
        await actions.focus();
        await expect(actions).toHaveCSS('opacity', '1');
        await page.keyboard.press('Enter');
        await expect(pin).toBeFocused();
        await expect(remove).toBeVisible();
        await expectScreenshot({component: page, nameSuffix: 'menu'});
        await page.keyboard.press('Space');
        await expect(actions).toBeFocused();
        await page.keyboard.press('Enter');
        await expect(unpin).toBeFocused();
        await page.keyboard.press('Space');
        await expect(actions).toBeFocused();
        await page.keyboard.press('Enter');
        await expect(pin).toBeFocused();
        await page.keyboard.press('ArrowDown');
        await expect(remove).toBeFocused();
        await page.keyboard.press('Space');
        await expect(row).toHaveCount(0);
        await expect(page.getByRole('dialog')).toBeVisible();
    });

    test('should reveal the desktop menu button on hover and Tab', async ({mount, page}) => {
        await mount(<HistoryStories.PinnedChats />);
        const row = page.getByRole('listitem').filter({hasText: 'Last message from chat 5'});
        const actions = row.getByRole('button', {name: 'Chat actions'});
        await expect(page.locator('.g-popup').first()).toHaveCSS('opacity', '1');
        await expect(actions).toHaveCSS('opacity', '0');
        const before = await actions.boundingBox();
        await row.hover();
        await expect(actions).toHaveCSS('opacity', '1');
        expect(await actions.boundingBox()).toEqual(before);
        await page.mouse.move(0, 0);
        await page.getByRole('combobox').focus();
        await page.keyboard.press('Tab');
        await expect(actions).toBeFocused();
        await expect(actions).toHaveCSS('opacity', '1');
        await page.keyboard.press('Enter');
        await expect(page.getByRole('menuitem', {name: 'Unpin chat'})).toBeFocused();
        await page.keyboard.press('Escape');
        await expect(page.getByRole('menu')).toBeHidden();
        await expect(actions).toBeFocused();
        await page.keyboard.press('ArrowUp');
        await expect(page.getByRole('menuitem', {name: 'Delete chat'})).toBeFocused();
        await page.keyboard.press('ArrowUp');
        await expect(page.getByRole('menuitem', {name: 'Unpin chat'})).toBeFocused();
    });

    test('should render local pins and restore them after remounting', async ({
        mount,
        page,
        expectScreenshot,
    }) => {
        await page.evaluate(() => localStorage.clear());
        let component = await mount(<HistoryStories.LocalPinnedChats />);
        const row = page.getByRole('listitem').filter({hasText: 'Last message from chat 2'});
        await row.hover();
        await row.getByRole('button', {name: 'Chat actions'}).click();
        await page.getByRole('menuitem', {name: 'Pin chat', exact: true}).click();
        await expect(row.getByRole('img', {name: 'Pinned chat'})).toBeVisible();
        await component.unmount();
        component = await mount(<HistoryStories.LocalPinnedChats />);
        await expect(row.getByRole('img', {name: 'Pinned chat'})).toBeVisible();
        await page.mouse.move(0, 0);
        await expectScreenshot({component: page});
        await component.unmount();
    });

    test('should render server pins and preserve focus across saving', async ({
        mount,
        page,
        expectScreenshot,
    }) => {
        await mount(<HistoryStories.ServerPinnedChats />);
        const row = page.getByRole('listitem').filter({hasText: 'Last message from chat 2'});
        const actions = row.getByRole('button', {name: 'Chat actions'});
        const pin = page.getByRole('menuitem', {name: 'Pin chat', exact: true});
        await expect(actions).toBeEnabled();
        await expectScreenshot({component: page});
        await actions.focus();
        await page.keyboard.press('Enter');
        await expect(pin).toBeFocused();
        await page.keyboard.press('Enter');
        await expect(actions).toBeFocused();
        await expect(row.getByRole('img', {name: 'Pinned chat'})).toBeVisible();
        await expect(actions).toBeFocused();
        await page.keyboard.press('Enter');
        await expect(page.getByRole('menuitem', {name: 'Unpin chat'})).toBeFocused();
        await page.keyboard.press('Enter');
        await expect(row.getByRole('img', {name: 'Pinned chat'})).toHaveCount(0);
        await expect(actions).toBeFocused();
    });

    for (const outcome of ['resolve', 'reject'] as const) {
        test(`should keep focus and ignore repeat requests during ${outcome} save`, async ({
            mount,
            page,
        }) => {
            await mount(<PendingPinnedHistory />);
            const row = page.getByRole('listitem').filter({hasText: 'Second chat'});
            const actions = row.getByRole('button', {name: 'Chat actions'});
            const pin = page.getByRole('menuitem', {name: 'Pin chat', exact: true});
            await actions.focus();
            await page.keyboard.press('Enter');
            await expect(pin).toBeFocused();
            await page.keyboard.press('Enter');
            await expect(actions).toBeFocused();
            await page.keyboard.press('Enter');
            await expect(pin).toBeDisabled();
            await pin.evaluate((button: HTMLButtonElement) => button.click());
            await expect(page.locator('[data-qa="save-count"]')).toHaveText('1');
            await page.keyboard.press('Escape');
            await expect(actions).toBeFocused();
            await page
                .getByRole('button', {name: outcome === 'resolve' ? 'Resolve save' : 'Reject save'})
                .evaluate((button: HTMLButtonElement) => button.click());
            await expect(actions).toBeFocused();
            await page.keyboard.press('Enter');
            const action = page.getByRole('menuitem', {
                name: outcome === 'resolve' ? 'Unpin chat' : 'Pin chat',
                exact: true,
            });
            await expect(action).toBeEnabled();
            await expect(action).toBeFocused();
            if (outcome === 'reject') {
                await expect(page.getByRole('alert')).toHaveText('Save failed');
                await page.keyboard.press('Enter');
                await expect(page.locator('[data-qa="save-count"]')).toHaveText('2');
            }
        });
    }

    test('should keep inline pin focused while saving and ignore repeat activation', async ({
        mount,
        page,
    }) => {
        await mount(<PendingPinnedHistory quickAccess />);
        const row = page.getByRole('listitem').filter({hasText: 'Second chat'});
        const pin = row.getByRole('button', {name: 'Pin chat', exact: true});
        const saveCount = page.locator('[data-qa="save-count"]');
        const requestCount = page.locator('[data-qa="pin-request-count"]');

        await pin.focus();
        await page.keyboard.press('Enter');
        await expect(saveCount).toHaveText('1');
        await expect(pin).toBeFocused();
        await expect(pin).toBeDisabled();

        await page.keyboard.press('Enter');
        await pin.evaluate((button: HTMLButtonElement) => button.click());
        await expect(requestCount).toHaveText('1');
        await expect(saveCount).toHaveText('1');
        await expect(pin).toBeFocused();

        await page
            .getByRole('button', {name: 'Resolve save'})
            .evaluate((button: HTMLButtonElement) => button.click());
        const unpin = row
            .filter({has: page.getByRole('img', {name: 'Pinned chat'})})
            .getByRole('button', {name: 'Unpin chat', exact: true});
        await expect(unpin).toBeEnabled();
        await expect(unpin).toBeFocused();
    });

    test('should not steal focus after a pending save completes', async ({mount, page}) => {
        await mount(<PendingPinnedHistory />);
        const row = page.getByRole('listitem').filter({hasText: 'Second chat'});
        await row.getByRole('button', {name: 'Chat actions'}).focus();
        await page.keyboard.press('Enter');
        await expect(page.getByRole('menuitem', {name: 'Pin chat', exact: true})).toBeFocused();
        await page.keyboard.press('Enter');
        await page.getByRole('button', {name: 'Resolve save'}).click();
        await expect(row.getByRole('img', {name: 'Pinned chat'})).toBeVisible();
        await expect(page.getByRole('button', {name: 'Resolve save'})).toBeFocused();
    });
});

test.describe('History pinned mobile', {tag: '@History'}, () => {
    test.use({viewport: {width: 375, height: 700}});
    test('should render mobile pins with a visible menu button', async ({
        mount,
        page,
        expectScreenshot,
    }) => {
        await mount(<HistoryStories.PinnedChatsMobile />);
        const row = page.getByRole('listitem').filter({hasText: 'Last message from chat 5'});
        const actions = row.getByRole('button', {name: 'Chat actions'});
        const actionsSheet = page.getByRole('dialog', {name: 'Chat actions'});
        const unpin = actionsSheet.getByRole('menuitem', {name: 'Unpin chat'});
        await expect(actions).toHaveCSS('opacity', '1');
        await expectScreenshot({component: page});
        await actions.click();
        await expect(actionsSheet).toHaveAttribute('aria-label', 'Chat actions');
        await expect(actionsSheet.getByText('Chat actions', {exact: true})).toBeHidden();
        await expect(unpin).not.toBeFocused();
        await expect(unpin).toBeVisible();
        await expect(actionsSheet.getByRole('menuitem', {name: 'Delete chat'})).toBeVisible();
        await expect(page.getByRole('dialog', {name: 'Delete chat'})).toBeHidden();
        await expectScreenshot({component: page, nameSuffix: 'menu'});
        await page.keyboard.press('Escape');
        await expect(actionsSheet).toBeHidden();
        await expect(actions).toBeFocused();

        await page.keyboard.press('Enter');
        await expect(unpin).toBeFocused();
        await unpin.click();
        await expect(actionsSheet).toBeHidden();
        await expect(row.getByRole('img', {name: 'Pinned chat'})).toHaveCount(0);
        await expect(page.getByRole('dialog', {name: 'Chat history'})).toBeVisible();
    });
});

test.describe('Quick access keyboard navigation', {tag: '@History'}, () => {
    test('should reveal the original row after unpinning from Quick access', async ({
        mount,
        page,
    }) => {
        await mount(<LongQuickAccessHistory />);
        const rows = page.getByRole('listitem').filter({hasText: 'Chat item 29'});
        await expect(rows).toHaveCount(2);
        const unpin = rows.first().getByRole('button', {name: 'Unpin chat'});
        await unpin.focus();
        await page.keyboard.press('Enter');

        await expect(rows).toHaveCount(1);
        const pin = rows.getByRole('button', {name: 'Pin chat', exact: true});
        await expect(pin).toBeFocused();
        await expect(pin).toBeInViewport();
    });

    test('should keep both actions keyboard reachable without search', async ({mount, page}) => {
        await mount(
            <div>
                <button type="button">Before history</button>
                <LongQuickAccessHistory searchable={false} />
            </div>,
        );
        const row = page.getByRole('listitem').filter({hasText: 'Chat item 29'}).first();
        await page.getByRole('button', {name: 'Before history'}).focus();

        await page.keyboard.press('Tab');
        await expect(row.getByRole('button', {name: 'Unpin chat'})).toBeFocused();
        await page.keyboard.press('Tab');
        await expect(row.getByRole('button', {name: 'Chat actions'})).toBeFocused();
    });
});
