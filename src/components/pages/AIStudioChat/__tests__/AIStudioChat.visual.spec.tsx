import {expect, test} from '~playwright/core';

import {AIStudioChatStories, DelayedFirstSend} from './helpersPlaywright';

test.describe('AIStudioChat', {tag: '@AIStudioChat'}, () => {
    test('should render playground state', async ({mount, expectScreenshot}) => {
        await mount(<AIStudioChatStories.Playground />);

        await expectScreenshot();
    });

    test('should render with initial messages', async ({mount, expectScreenshot}) => {
        await mount(<AIStudioChatStories.WithInitialMessages />);

        await expectScreenshot();
    });

    test('should render with history enabled', async ({mount, expectScreenshot}) => {
        await mount(<AIStudioChatStories.WithHistory />);

        await expectScreenshot();
    });

    test('restores New chat across different reserved IDs', async ({mount, page}) => {
        const renderChat = () =>
            mount(
                <AIStudioChatStories.WithHistory
                    initialMessages={[]}
                    preserveDrafts
                    draftStorage={{scope: 'studio', storage: 'localStorage'}}
                />,
            );
        const chat = await renderChat();
        const input = page.locator('textarea').first();
        await input.fill('Still composing');
        await chat.unmount();
        await renderChat();
        await expect(input).toHaveValue('Still composing');
    });

    test('keeps the first draft across remount when onBeforeSend cancels', async ({mount}) => {
        const chat = await mount(<DelayedFirstSend />);
        const input = chat.locator('textarea').first();
        await input.fill('Still unsent');
        await input.press('Enter');
        await chat.getByRole('button', {name: 'Reopen chat'}).click();
        await expect(input).toHaveValue('');
        await chat.getByRole('button', {name: 'Reject send'}).click();
        await expect(input).toHaveValue('Still unsent');
    });

    test('clears the first saved draft after an accepted request', async ({mount, page}) => {
        await page.route('**/first-draft', (route) =>
            route.fulfill({
                status: 200,
                contentType: 'text/event-stream',
                body: 'data: {"type":"response.output_text.delta","delta":"Accepted"}\n\ndata: [DONE]\n\n',
            }),
        );
        const open = () =>
            mount(
                <AIStudioChatStories.WithHistory
                    apiUrl="/first-draft"
                    initialMessages={[]}
                    preserveDrafts
                    draftStorage={{scope: 'accepted', storage: 'localStorage'}}
                />,
            );
        const chat = await open();
        const input = page.locator('textarea').first();
        await input.fill('First request');
        await input.press('Enter');
        await expect(chat.getByText('Accepted', {exact: true})).toBeVisible();
        await chat.unmount();
        await open();
        await expect(input).toHaveValue('');
        await expect
            .poll(() => page.evaluate(() => Object.values(localStorage).includes('First request')))
            .toBe(false);
    });

    test('restores the first failed draft in its assigned chat and clears it on Retry', async ({
        mount,
        page,
    }) => {
        await page.setViewportSize({width: 1200, height: 800});
        await page.route('**/draft-retry', (route) =>
            route.fulfill({
                status: 200,
                contentType: 'text/event-stream',
                body: 'data: {"type":"response.output_text.delta","delta":"Accepted"}\n\ndata: [DONE]\n\n',
            }),
        );
        await page.route('**/draft-retry', (route) => route.fulfill({status: 503}), {times: 1});
        const chat = await mount(
            <AIStudioChatStories.WithHistory
                apiUrl="/draft-retry"
                initialMessages={[]}
                preserveDrafts
                draftStorage={{scope: 'retry', storage: 'localStorage'}}
            />,
        );
        const input = chat.locator('textarea').first();
        await input.fill('First request');
        await input.press('Enter');
        const retry = chat.getByRole('button', {name: 'Retry'});
        await expect(retry).toBeVisible();
        await expect(input).toHaveValue('First request');
        await expect
            .poll(() =>
                page.evaluate(() =>
                    Object.values(localStorage).filter((value) => value === 'First request'),
                ),
            )
            .toHaveLength(1);
        await retry.click();
        await expect(chat.getByText('Accepted', {exact: true})).toBeVisible();
        await expect(input).toHaveValue('');
        await chat.getByRole('button', {name: 'History'}).click();
        const history = page.getByRole('dialog', {name: 'Chat history'});
        const row = history.getByRole('listitem').filter({
            has: page.getByText('Accepted', {exact: true}),
        });
        await row.hover();
        await row.getByRole('button', {name: 'Chat actions'}).click();
        await page.getByRole('menuitem', {name: 'Delete chat'}).click();
        await expect(chat.getByText('Accepted', {exact: true})).toHaveCount(0);
        await expect
            .poll(() => page.evaluate(() => Object.values(localStorage).includes('First request')))
            .toBe(false);
        await expect(input).toHaveValue('');
    });

    test('should render with welcome config', async ({mount, expectScreenshot}) => {
        await mount(<AIStudioChatStories.WithWelcomeConfig />);

        await expectScreenshot();
    });

    test('should render with file attachments', async ({mount, expectScreenshot}) => {
        await mount(<AIStudioChatStories.WithFileAttachments />);

        await expectScreenshot();
    });

    test('should render with system prompt', async ({mount, expectScreenshot}) => {
        await mount(<AIStudioChatStories.WithSystemPrompt />);

        await expectScreenshot();
    });

    test('should render with MCP tool call', async ({mount, expectScreenshot}) => {
        await mount(<AIStudioChatStories.WithMcpToolCall />);

        await expectScreenshot();
    });

    test('should show send button in ready state', async ({mount, page}) => {
        await mount(<AIStudioChatStories.Playground />);

        const textarea = page.getByRole('textbox');
        await expect(textarea).toBeVisible();
    });
});
