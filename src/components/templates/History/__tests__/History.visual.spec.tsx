import {expect, test} from '~playwright/core';

import {HistoryStories} from './helpersPlaywright';

test.describe('History', {tag: '@History'}, () => {
    test('should render default view', async ({mount, expectScreenshot}) => {
        await mount(<HistoryStories.Playground />);

        await expectScreenshot();
    });

    test('should add a tooltip for an overflowing chat label', async ({mount, page}) => {
        await mount(<HistoryStories.Playground />);

        const label = page.locator('.g-aikit-history__chat-content').first();
        const tooltipText = 'Looooooooong last message for example ellipsis from chat 1';

        await label.hover();
        await expect(page.getByRole('tooltip')).toHaveText(tooltipText);
    });

    test('should not add a tooltip for a label without overflow', async ({mount, page}) => {
        await mount(<HistoryStories.Playground />);

        await page.locator('.g-aikit-history__chat-content').nth(1).hover();
        await page.waitForTimeout(400);

        await expect(page.getByRole('tooltip')).toHaveCount(0);
    });

    test('should render with selected chat', async ({mount, expectScreenshot}) => {
        await mount(<HistoryStories.WithSelectedChat />);

        await expectScreenshot();
    });

    test('should render with load more button', async ({mount, expectScreenshot}) => {
        await mount(<HistoryStories.WithLoadMore />);

        await expectScreenshot();
    });

    test('should render lazy load more state', async ({mount, page, expectScreenshot}) => {
        await mount(<HistoryStories.WithLazyLoadMore />);

        await page.waitForTimeout(1000);

        await expectScreenshot();
    });

    test('should render without search', async ({mount, expectScreenshot}) => {
        await mount(<HistoryStories.WithoutSearch />);

        await expectScreenshot();
    });

    test('should render without grouping', async ({mount, expectScreenshot}) => {
        await mount(<HistoryStories.WithoutGrouping />);

        await expectScreenshot();
    });

    test('should render without actions', async ({mount, page, expectScreenshot}) => {
        await mount(<HistoryStories.WithoutActions onDeleteChat={() => Promise.resolve()} />);

        await expect(page.getByRole('list')).toBeVisible();
        await expect(page.getByRole('button', {name: 'Chat actions'})).toHaveCount(0);
        await expectScreenshot();
    });

    test('should render empty state', async ({mount, expectScreenshot}) => {
        await mount(<HistoryStories.EmptyState />);

        await expectScreenshot();
    });

    test('should render with load more and delete', async ({mount, expectScreenshot}) => {
        await mount(<HistoryStories.WithLoadMoreAndDelete />);

        await expectScreenshot();
    });

    test('should render with custom empty placeholder', async ({mount, expectScreenshot}) => {
        await mount(<HistoryStories.WithCustomEmptyPlaceholder />);

        await expectScreenshot();
    });

    test('should render with custom filter', async ({mount, expectScreenshot}) => {
        await mount(<HistoryStories.WithCustomFilter />);

        await expectScreenshot();
    });

    test('should render not force open', async ({mount, expectScreenshot}) => {
        await mount(<HistoryStories.NotForceOpen />);

        await expectScreenshot();
    });

    test('should dismiss trigger tooltip when history opens', async ({mount, page}) => {
        await mount(<HistoryStories.NotForceOpen />);

        const trigger = page.getByRole('button').first();
        await trigger.hover();
        await expect(page.getByText('Chat History')).toBeVisible();

        await trigger.click();

        await expect(page.locator('.g-aikit-history__container')).toBeVisible();
        await expect(page.getByText('Chat History')).toHaveCount(0);
    });

    test('should move the focus into the popup when it opens', async ({mount, page}) => {
        await mount(<HistoryStories.NotForceOpen />);

        await page.getByRole('button').first().click();

        const popup = page.getByRole('dialog');
        await expect(popup).toBeVisible();
        await expect(popup).toBeFocused();

        await page.keyboard.press('Tab');
        await expect(page.getByPlaceholder('Search your chats')).toBeFocused();
    });

    test('should give the popup an accessible name', async ({mount, page}) => {
        await mount(<HistoryStories.NotForceOpen />);

        await page.getByRole('button').first().click();

        await expect(page.getByRole('dialog', {name: 'Chat history'})).toBeVisible();
    });

    test('should keep the focus inside the popup while tabbing', async ({mount, page}) => {
        await mount(<HistoryStories.NotForceOpen />);

        await page.getByRole('button').first().click();
        await expect(page.getByRole('dialog')).toBeVisible();

        for (let i = 0; i < 12; i++) {
            await page.keyboard.press('Tab');
            await expect(page.locator('[data-floating-ui-portal] :focus')).toHaveCount(1);
        }

        await page.keyboard.press('Shift+Tab');
        await expect(page.locator('[data-floating-ui-portal] :focus')).toHaveCount(1);
    });

    test('should close on Escape and return the focus to the trigger', async ({mount, page}) => {
        await mount(<HistoryStories.NotForceOpen />);

        const trigger = page.getByRole('button').first();
        await trigger.click();
        await expect(page.getByRole('dialog')).toBeVisible();

        await page.keyboard.press('Escape');

        await expect(page.locator('.g-aikit-history__container')).toHaveCount(0);
        await expect(trigger).toBeFocused();
    });

    test('should leave the focus on the trigger with modal={false}', async ({mount, page}) => {
        await mount(<HistoryStories.NotForceOpen modal={false} />);

        const trigger = page.getByRole('button').first();
        await trigger.click();

        await expect(page.locator('.g-aikit-history__container')).toBeVisible();
        await expect(trigger).toBeFocused();
    });

    test('should use a custom date format for older groups', async ({mount, page}) => {
        await mount(
            <HistoryStories.Playground
                chats={[
                    {
                        id: 'custom-date-chat',
                        name: 'Custom date chat',
                        createTime: '2020-01-15T12:00:00.000Z',
                        metadata: {},
                    },
                ]}
                dateFormat="DD/MM/YYYY"
            />,
        );

        await expect(page.getByText('15/01/2020')).toBeVisible();
    });

    test('should render loading state', async ({mount, expectScreenshot}) => {
        await mount(<HistoryStories.Loading />);

        await expectScreenshot();
    });

    test('should show the chat menu button loading while deleting chat', async ({
        mount,
        page,
        expectScreenshot,
    }) => {
        await mount(<HistoryStories.DeleteChat />);

        await page.getByRole('button').click();
        await page.locator('.g-aikit-history__container').waitFor({state: 'visible'});
        // Hovering while the popup is still fading in makes Chromium decide the item is not fully
        // visible and scroll it into view, which leaves the list offset by the height of the first
        // date group for the rest of the test and cuts that group off the screenshot.
        await expect(page.locator('.g-popup').first()).toHaveCSS('opacity', '1');

        const chatItem = page.locator('.g-aikit-history__chat-item').first();
        await chatItem.hover();
        const actions = chatItem.getByRole('button', {name: 'Chat actions'});
        await actions.click();
        await page.getByRole('menuitem', {name: 'Delete chat'}).click();
        await expect(page.getByRole('menu', {name: 'Chat actions'})).toBeHidden();
        await expect(actions).toBeDisabled();
        await chatItem.hover({position: {x: 4, y: 4}});

        await expectScreenshot();
    });

    test('should remove deleted chat from list after deletion completes', async ({
        mount,
        page,
        expectScreenshot,
    }) => {
        await mount(<HistoryStories.DeleteChat />);

        await page.getByRole('button').click();
        await page.locator('.g-aikit-history__container').waitFor({state: 'visible'});
        // Hovering while the popup is still fading in makes Chromium decide the item is not fully
        // visible and scroll it into view, which leaves the list offset by the height of the first
        // date group for the rest of the test and cuts that group off the screenshot.
        await expect(page.locator('.g-popup').first()).toHaveCSS('opacity', '1');

        await page.locator('.g-aikit-history__chat-item').first().hover();
        const firstChat = page.getByRole('listitem').filter({
            has: page.getByText('Looooooooong last message for example ellipsis from chat 1', {
                exact: true,
            }),
        });
        await firstChat.getByRole('button', {name: 'Chat actions'}).click();
        await page.getByRole('menuitem', {name: 'Delete chat'}).click();
        await page.mouse.move(0, 0);

        await expect(firstChat).toHaveCount(0);
        await expect(page.getByRole('dialog', {name: 'Chat history'})).toBeVisible();

        await expectScreenshot();
    });
});

test.describe('History mobile', {tag: '@History'}, () => {
    test.use({viewport: {width: 375, height: 700}});

    test('should open actions for chats added after clearing search', async ({mount, page}) => {
        const first = {id: 'first', name: 'First chat', createTime: '2025-11-12'};
        const second = {id: 'second', name: 'Second chat', createTime: '2025-11-11'};
        const component = await mount(<HistoryStories.MobileSheet chats={[first]} />);
        const search = page.getByRole('combobox');
        await search.fill('missing');
        await expect(page.getByText('First chat')).toBeHidden();
        await search.fill('');
        await expect(page.getByText('First chat')).toBeVisible();
        await component.update(<HistoryStories.MobileSheet chats={[first, second]} />);
        const row = page.getByRole('listitem').filter({hasText: 'Second chat'});
        await row.getByRole('button', {name: 'Chat actions'}).click();
        await expect(page.getByRole('menuitem', {name: 'Delete chat'})).toBeVisible();
    });

    test('Mobile history updates pending actions without an activity store', async ({
        mount,
        page,
    }) => {
        const chats = [{id: 'approval', name: 'Deployment', createTime: '2026-01-15T12:00:00Z'}];
        const history = await mount(<HistoryStories.MobileSheet chats={chats} />);
        const sheet = page.locator('[data-qa="history-sheet"]');
        const waiting = sheet.getByRole('img', {name: 'Waiting for your action'});
        await expect(sheet.getByText('Deployment')).toBeVisible();
        await expect(waiting).toHaveCount(0);
        await history.update(
            <HistoryStories.MobileSheet chats={chats} actionRequiredChatIds={['approval']} />,
        );
        await expect(waiting).toBeVisible();
        await history.update(
            <HistoryStories.MobileSheet chats={chats} actionRequiredChatIds={[]} />,
        );
        await expect(waiting).toHaveCount(0);
        await expect(sheet.getByText('Deployment')).toBeVisible();
    });

    test('should render in a sheet in mobile mode', async ({mount, page, expectScreenshot}) => {
        await mount(<HistoryStories.MobileSheet />);

        await expect(page.locator('[data-qa="history-sheet"]')).toBeVisible();
        await page.waitForTimeout(500);

        await expectScreenshot({component: page});
    });

    test('should hide the sheet title but keep the accessible name', async ({
        mount,
        page,
        expectScreenshot,
    }) => {
        await mount(<HistoryStories.MobileSheet showSheetTitle={false} />);

        const sheet = page.getByRole('dialog', {name: 'Chat history'});

        await expect(sheet).toBeVisible();
        await expect(page.getByText('Chat history', {exact: true})).toBeHidden();
        await page.waitForTimeout(500);

        await expectScreenshot({component: page});
    });

    test('should delete without confirmation by default in mobile mode', async ({mount, page}) => {
        await mount(<HistoryStories.MobileSheet />);

        const history = page.getByRole('dialog', {name: 'Chat history'});
        const actions = history.getByRole('button', {name: 'Chat actions'});
        await expect(actions.first()).toBeVisible();
        const initialChatCount = await actions.count();
        await actions.first().click();
        await page
            .getByRole('dialog', {name: 'Chat actions'})
            .getByRole('menuitem', {name: 'Delete chat'})
            .click();
        await expect(actions).toHaveCount(initialChatCount - 1);
        await expect(page.getByRole('dialog', {name: 'Delete chat'})).toBeHidden();
    });

    test('should confirm chat deletion in a sheet on mobile', async ({
        mount,
        page,
        expectScreenshot,
    }) => {
        await mount(<HistoryStories.MobileSheet confirmDeleteOnMobile />);

        const history = page.getByRole('dialog', {name: 'Chat history'});
        const actions = history.getByRole('button', {name: 'Chat actions'});
        const actionsSheet = page.getByRole('dialog', {name: 'Chat actions'});
        const initialChatCount = await actions.count();
        await actions.first().click();
        const confirmation = page.getByRole('dialog', {name: 'Delete chat'});
        await expect(actionsSheet).toBeVisible();
        await expect(confirmation).toBeHidden();
        await actionsSheet.getByRole('menuitem', {name: 'Delete chat'}).click();

        const cancel = confirmation.getByRole('button', {name: 'Cancel'});
        await expect(confirmation).toBeVisible();
        await expect(actionsSheet).toBeHidden();
        await expect(actions.first()).toBeDisabled();
        await expect(cancel).not.toBeFocused();
        await page.mouse.move(0, 0);
        // Capture the fixed sheet at viewport size, without the story frame below it.
        await expectScreenshot({component: page});

        await cancel.click();
        await expect(confirmation).toBeHidden();
        await expect(actions.first()).toBeFocused();
        await expect(actions).toHaveCount(initialChatCount);

        const remove = actionsSheet.getByRole('menuitem', {name: 'Delete chat'});
        const confirm = confirmation.getByRole('button', {name: 'Delete'});
        await page.keyboard.press('Enter');
        await expect(remove).toBeFocused();
        await page.keyboard.press('Enter');
        await expect(cancel).toBeFocused();
        await page.keyboard.press('Tab');
        await expect(confirm).toBeFocused();
        await page.keyboard.press('Shift+Tab');
        await expect(cancel).toBeFocused();
        await page.keyboard.press('Escape');
        await expect(confirmation).toBeHidden();
        await expect(actions.first()).toBeFocused();

        await page.keyboard.press('Enter');
        await expect(remove).toBeFocused();
        await page.keyboard.press('Enter');
        await confirm.click();
        await expect(confirmation).toBeHidden();
        await expect(actions).toHaveCount(initialChatCount - 1);
    });

    test('should keep history open when swiping away the delete confirmation', async ({
        mount,
        page,
    }) => {
        await mount(<HistoryStories.MobileSheet confirmDeleteOnMobile />);

        const history = page.getByRole('dialog', {name: 'Chat history'});
        await history.getByRole('button', {name: 'Chat actions'}).first().click();
        await page
            .getByRole('dialog', {name: 'Chat actions'})
            .getByRole('menuitem', {name: 'Delete chat'})
            .click();

        const confirmation = page.getByRole('dialog', {name: 'Delete chat'});
        const swipeArea = confirmation.locator('[data-qa="sheet-swipe-area"]');
        await expect(swipeArea).toBeVisible();
        await swipeArea.evaluate((target) => {
            const start = new Touch({identifier: 0, target, clientX: 180, clientY: 480});
            const end = new Touch({identifier: 0, target, clientX: 180, clientY: 620});
            target.dispatchEvent(new TouchEvent('touchstart', {bubbles: true, touches: [start]}));
            target.dispatchEvent(new TouchEvent('touchmove', {bubbles: true, touches: [end]}));
            target.dispatchEvent(
                new TouchEvent('touchend', {bubbles: true, changedTouches: [end]}),
            );
        });

        await expect(confirmation).toBeHidden();
        await expect(history).toBeVisible();
    });

    test('should close the sheet after a chat click', async ({mount, page}) => {
        await mount(<HistoryStories.MobileSheet />);

        await expect(page.locator('[data-qa="history-sheet"]')).toBeVisible();

        await page.locator('.g-aikit-history__chat-item').first().click();

        await expect(page.locator('[data-qa="history-sheet"]')).toBeHidden();
    });

    test('should render empty state in a sheet in mobile mode', async ({
        mount,
        page,
        expectScreenshot,
    }) => {
        await mount(<HistoryStories.MobileSheetEmptyState />);

        await expect(page.locator('[data-qa="history-sheet"]')).toBeVisible();
        await page.waitForTimeout(500);

        await expectScreenshot({component: page});
    });
});
