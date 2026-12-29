import {expect, test} from '~playwright/core';

import {HistoryStories, RetrySearch} from './helpersPlaywright';

test.describe('Message search', {tag: '@History'}, () => {
    test('highlights matches and opens the chat from a later page', async ({
        mount,
        page,
        expectScreenshot,
    }) => {
        const selected: string[] = [];
        await mount(
            <HistoryStories.MessageSearch onSelectChat={(chat) => selected.push(chat.id)} />,
        );
        const input = page.getByPlaceholder('Search messages');
        await input.fill('migration');
        await expect(page.locator('mark')).toHaveText(['migration', 'Migration']);
        await input.blur();
        await expectScreenshot({component: page.locator('.g-aikit-history__container')});
        await page.getByRole('button', {name: 'Show more results'}).press('Space');
        await expect(input).toBeFocused();
        await page.getByText('plan with the team.', {exact: false}).click();
        await expect.poll(() => selected).toEqual(['planning']);
        await expect(input).toBeHidden();
    });

    test('highlights original characters when lowercasing expands a letter', async ({
        mount,
        page,
    }) => {
        const chat = {id: 'city', name: 'Planning', createTime: null};
        await mount(
            <HistoryStories.MessageSearch
                messageSearch={{
                    messages: [{chat, messageId: '1', text: 'İstanbul migration plan'}],
                }}
            />,
        );
        const input = page.getByPlaceholder('Search messages');
        await input.fill('migration');
        await expect(page.locator('mark')).toHaveText('migration');
        await input.fill('i\u0307stanbul');
        await expect(page.locator('mark')).toHaveText('İstanbul');
    });

    test('clears message results and keeps the normal list on mobile', async ({
        mount,
        page,
        expectScreenshot,
    }) => {
        await page.setViewportSize({width: 390, height: 800});
        await mount(<HistoryStories.MobileMessageSearch />);
        const input = page.getByPlaceholder('Search messages');
        await input.fill('rollback');
        await expect(page.locator('mark')).toHaveText('rollback');
        await input.blur();
        await expectScreenshot({component: page});
        await input.fill('unknown');
        await expect(page.getByText('No chats match your search')).toBeVisible();
        await input.fill('');
        await expect(page.getByText('Release planning')).toBeVisible();
    });

    test('retries a failed inline search without losing keyboard focus', async ({mount, page}) => {
        await mount(<RetrySearch />);
        const input = page.getByPlaceholder('Search messages');
        await input.fill('migration');
        await expect(page.getByRole('alert')).toBeVisible();
        await page.getByRole('button', {name: 'Try again'}).press('Space');
        await expect(page.locator('mark')).toHaveText('Migration');
        await expect(input).toBeFocused();
    });

    test('finds an unloaded chat on the server and selects it with Enter', async ({
        mount,
        page,
        expectScreenshot,
    }) => {
        const selected: string[] = [];
        await mount(
            <HistoryStories.ServerMessageSearch onSelectChat={(chat) => selected.push(chat.id)} />,
        );
        const input = page.getByPlaceholder('Search messages');
        await input.fill('migration');
        await expect(page.locator('mark')).toHaveCount(2);
        await page.keyboard.press('ArrowDown');
        await input.fill('database');
        await expect(page.getByRole('status', {name: 'Searching messages'})).toBeVisible();
        await page.keyboard.press('Enter');
        await expect(page.getByText('Archived project')).toBeVisible();
        await expectScreenshot({component: page.locator('.g-aikit-history__container')});
        await page.keyboard.press('Enter');
        await expect.poll(() => selected).toEqual(['archive']);
    });
});
