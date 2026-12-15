import {expect, test} from '~playwright/core';

import {ChatContainerStories} from './helpersPlaywright';

test.describe('Chat renaming', {tag: '@ChatContainer'}, () => {
    test('validates, retains a failed edit, retries and updates the history and header', async ({
        mount,
        page,
        expectScreenshot,
    }) => {
        await page.setViewportSize({width: 1440, height: 900});
        const story = await mount(<ChatContainerStories.RenameChatWithBackend />);
        const history = story.getByRole('complementary', {name: 'Chat history'});
        const actions = history.getByRole('button', {name: 'Chat actions'});
        const dialog = page.getByRole('dialog', {name: 'Rename chat'});
        const input = dialog.getByRole('textbox', {name: 'Chat name'});
        const save = dialog.getByRole('button', {name: 'Save'});
        const rejectSave = story.getByRole('switch', {name: 'Reject the next save'});

        await rejectSave.press('Space');
        await actions.press('Enter');
        await page.getByRole('menuitem', {name: 'Rename chat'}).press('Enter');
        await expect(input).toBeFocused();
        await expect(input).toHaveValue('Release notes');
        await expect(save).toBeDisabled();
        await input.fill('Discard this');
        await dialog.getByRole('button', {name: 'Cancel'}).click();
        await expect(dialog).toBeHidden();
        await expect(history.getByText('Release notes', {exact: true})).toBeVisible();

        await actions.press('Enter');
        await page.getByRole('menuitem', {name: 'Rename chat'}).press('Enter');
        await input.fill('Reserved');
        await input.press('Enter');
        await expect(dialog.getByRole('alert')).toHaveText('This name is reserved.');
        await input.fill('Quarterly review');
        await input.press('Enter');
        await expect(save).toBeDisabled();
        await expect(dialog.locator('form')).toHaveAttribute('aria-busy', 'true');
        await expect(dialog.getByRole('alert')).toHaveText('The server rejected this name.');
        await expect(input).toHaveValue('Quarterly review');
        await expectScreenshot({component: page, fullPage: true});
        await input.fill('  Quarterly review  ');
        await input.press('Enter');
        await expect(dialog).toBeHidden();
        await expect(history.getByRole('row').filter({hasText: 'Quarterly review'})).toBeVisible();
        await expect(story.locator('.g-aikit-header').getByText('Quarterly review')).toBeVisible();

        await history.getByPlaceholder('Search your chats').fill('Quarterly');
        await expect(history.getByRole('row').filter({hasText: 'Quarterly review'})).toBeVisible();

        await story.getByRole('switch', {name: 'Enable renaming'}).press('Space');
        await expect(actions).toHaveCount(0);
    });

    test('repairs malformed local storage when renaming from the desktop history popup', async ({
        mount,
        page,
    }) => {
        await page.setViewportSize({width: 1440, height: 900});
        const key = 'aikit-storybook:rename-demo';
        const malformed = '{invalid JSON';
        await page.evaluate(
            ({key: targetKey, malformed: invalidRecord}) =>
                localStorage.setItem(targetKey, invalidRecord),
            {
                key,
                malformed,
            },
        );
        const story = await mount(
            <ChatContainerStories.RenameChatInLocalStorage historyLayout="popup" />,
        );
        await expect(story.locator('.g-aikit-header').getByText('Release notes')).toBeVisible();
        expect(await page.evaluate((targetKey) => localStorage.getItem(targetKey), key)).toBe(
            malformed,
        );
        await story.getByRole('button', {name: 'History', exact: true}).click();
        const history = page.getByRole('dialog', {name: 'Chat history'});
        await history.getByRole('row').hover();
        await history.getByRole('button', {name: 'Chat actions'}).click();
        await page.getByRole('menuitem', {name: 'Rename chat'}).click();
        const dialog = page.getByRole('dialog', {name: 'Rename chat'});
        await dialog.getByRole('textbox', {name: 'Chat name'}).fill('Notes from the popup');
        await dialog.getByRole('button', {name: 'Save'}).click();
        await expect(dialog).toBeHidden();
        await expect(
            story.locator('.g-aikit-header').getByText('Notes from the popup'),
        ).toBeVisible();

        await story.unmount();
        const restored = await mount(
            <ChatContainerStories.RenameChatInLocalStorage historyLayout="popup" />,
        );
        await expect(
            restored.locator('.g-aikit-header').getByText('Notes from the popup'),
        ).toBeVisible();
        await restored.getByRole('button', {name: 'History', exact: true}).click();
        await history.getByPlaceholder('Search your chats').fill('from the popup');
        await expect(
            history.getByRole('row').filter({hasText: 'Notes from the popup'}),
        ).toBeVisible();
    });

    test('renames on mobile and restores a long custom title after remounting', async ({
        mount,
        page,
        expectScreenshot,
    }) => {
        await page.setViewportSize({width: 420, height: 830});
        const longName = 'Quarterly planning notes for the release and the upcoming design review';
        const story = await mount(<ChatContainerStories.RenameChatInLocalStorage mobile />);
        const openHistory = () => page.getByRole('button', {name: 'History', exact: true}).click();
        const history = page.getByRole('dialog', {name: 'Chat history'});
        await openHistory();
        await history.getByRole('button', {name: 'Chat actions'}).click();
        await page.getByRole('menuitem', {name: 'Rename chat'}).click();
        const dialog = page.getByRole('dialog', {name: 'Rename chat'});
        const input = dialog.getByRole('textbox', {name: 'Chat name'});
        await expect(input).toHaveValue('Release notes');
        await input.fill(longName);
        await expectScreenshot({component: page, fullPage: true});
        await page.evaluate(() => {
            const viewport = window.visualViewport;
            if (viewport) {
                Object.defineProperty(viewport, 'height', {
                    configurable: true,
                    value: window.innerHeight - 300,
                });
                viewport.dispatchEvent(new Event('resize'));
            }
        });
        const save = dialog.getByRole('button', {name: 'Save'});
        const saveBottom = () => save.evaluate((button) => button.getBoundingClientRect().bottom);
        await expect.poll(saveBottom).toBeLessThanOrEqual(530);
        await page.evaluate(() => {
            const viewport = window.visualViewport;
            if (viewport) {
                Reflect.deleteProperty(viewport, 'height');
                viewport.dispatchEvent(new Event('resize'));
            }
        });
        await save.click();
        await expect(dialog).toBeHidden();
        await expect(history.getByRole('row').filter({hasText: longName})).toBeVisible();
        await story.unmount();

        const restored = await mount(<ChatContainerStories.RenameChatInLocalStorage mobile />);
        await expect(restored.locator('.g-aikit-header').getByText(longName)).toBeVisible();
        await openHistory();
        await expect(history.getByRole('row').filter({hasText: longName})).toBeVisible();
    });
});
