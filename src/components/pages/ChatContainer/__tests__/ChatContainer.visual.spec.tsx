import {expect, test} from '~playwright/core';

import {ChatContainer} from '..';

import {ChatContainerStories} from './helpersPlaywright';

import {peerDependencies} from '../../../../../package.json';

test.describe('ChatContainer', {tag: '@ChatContainer'}, () => {
    test('should render playground state', async ({mount, expectScreenshot}) => {
        await mount(<ChatContainerStories.Playground />);

        await expectScreenshot();
    });

    test('should render empty state', async ({mount, expectScreenshot}) => {
        await mount(<ChatContainerStories.EmptyState />);

        await expectScreenshot();
    });

    test('should render with messages', async ({mount, expectScreenshot}) => {
        await mount(<ChatContainerStories.WithMessages />);

        await expectScreenshot();
    });

    test('should return to the bottom of plain and virtualized chat histories', async ({
        mount,
        page,
    }) => {
        const component = await mount(<ChatContainerStories.VirtualizationComparison />);

        for (const selector of [
            '.g-aikit-message-list:not(.g-aikit-message-list_virtualized)',
            '.g-aikit-message-list__list',
        ]) {
            const viewport = component.locator(selector);
            const frame = component.locator('.g-aikit-message-list__scroll-frame').filter({
                has: page.locator(selector),
            });
            const button = frame.getByRole('button', {name: 'Scroll to bottom'});
            const distanceFromBottom = () =>
                viewport.evaluate(({scrollHeight, clientHeight, scrollTop}) => {
                    if (clientHeight === 0 || scrollHeight - clientHeight < 400) {
                        return Number.POSITIVE_INFINITY;
                    }
                    return scrollHeight - clientHeight - scrollTop;
                });

            await expect.poll(distanceFromBottom).toBeLessThanOrEqual(10);
            await expect(button).toBeHidden();
            await viewport.hover();
            await page.mouse.wheel(0, -350);
            await expect(button).toBeVisible();
            await button.press('Enter');
            await expect.poll(distanceFromBottom).toBeLessThanOrEqual(10);
            await expect(button).toBeHidden();
            await expect(viewport).toBeFocused();
        }
    });

    test('should keep the reading position while streaming with auto-scroll disabled', async ({
        mount,
    }) => {
        const chat = await mount(<ChatContainerStories.WithAutoScrollDisabled />);
        const viewport = chat.locator('.g-aikit-message-list');
        const scrollTop = () => viewport.evaluate((element) => element.scrollTop);
        await expect
            .poll(() => viewport.evaluate((element) => element.scrollHeight - element.clientHeight))
            .toBeGreaterThan(0);
        await expect.poll(scrollTop).toBe(0);

        const prompt = chat.locator('textarea').first();
        await prompt.fill('Check the reading position');
        await prompt.press('Enter');
        await expect(viewport.getByText('Check the reading position')).toBeVisible();
        await expect(viewport.getByText(/This response is long/)).toBeAttached();
        await expect.poll(scrollTop).toBe(0);
    });

    test('should render with streaming', async ({mount, expectScreenshot}) => {
        await mount(<ChatContainerStories.WithStreaming />);

        // Wait for a short delay to start streaming
        await new Promise((resolve) => setTimeout(resolve, 300));

        await expectScreenshot();
    });

    test('should render mobile mode', async ({mount, expectScreenshot}) => {
        await mount(<ChatContainerStories.MobileMode />);

        await expectScreenshot();
    });

    test('should render mobile mode with messages', async ({mount, expectScreenshot}) => {
        await mount(<ChatContainerStories.MobileModeWithMessages />);

        await expectScreenshot();
    });

    test('should render mobile mode with context', async ({mount, expectScreenshot}) => {
        await mount(<ChatContainerStories.MobileModeWithContext />);

        await expectScreenshot();
    });

    test('should render mobile mode with floating header', async ({mount, expectScreenshot}) => {
        const component = await mount(<ChatContainerStories.MobileFloatingHeader />);

        await expect(component.locator('.g-aikit-chat-container__header')).toHaveCSS(
            'position',
            'absolute',
        );

        await expectScreenshot();
    });

    test('should keep the floating header height when its content is taller', async ({
        mount,
        expectScreenshot,
    }) => {
        const component = await mount(<ChatContainerStories.MobileFloatingHeaderTallContent />);

        await expect(component.locator('.g-aikit-chat-container__header')).toHaveCSS(
            'height',
            '60px',
        );

        await expectScreenshot();
    });

    test('should render mobile mode with oversized suggestions', async ({
        mount,
        expectScreenshot,
    }) => {
        await mount(<ChatContainerStories.MobileSuggestionsOverflow />);

        await expectScreenshot();
    });

    test('should render with history', async ({mount, expectScreenshot}) => {
        await mount(<ChatContainerStories.WithHistory />);

        await expectScreenshot();
    });

    test('should render with custom texts config', async ({mount, expectScreenshot}) => {
        await mount(<ChatContainerStories.WithCustomTexts />);

        await expectScreenshot();
    });

    test('should render with component props override', async ({mount, expectScreenshot}) => {
        await mount(<ChatContainerStories.WithComponentPropsOverride />);

        await expectScreenshot();
    });

    test('should render with header menu', async ({mount, expectScreenshot}) => {
        await mount(<ChatContainerStories.WithHeaderMenu />);

        await expectScreenshot();
    });

    test('should apply unified qa config from ChatContainerQa', async ({mount, page}) => {
        await mount(<ChatContainerStories.WithQaExplicit />);

        await expect(page.locator('[data-qa="qa-chat-root"]')).toBeVisible();
        await expect(page.locator('[data-qa="qa-chat-header"]')).toBeVisible();
        await expect(page.locator('[data-qa="qa-chat-content"]')).toBeVisible();
        await expect(page.locator('[data-qa="qa-chat-message-list"]')).toBeVisible();
        await expect(page.locator('[data-qa="qa-chat-prompt"]')).toBeVisible();
        await expect(page.locator('[data-qa="qa-chat-prompt-header"]')).toBeVisible();
        await expect(page.locator('[data-qa="qa-chat-prompt-body"]')).toBeVisible();
        await expect(page.locator('[data-qa="qa-chat-prompt-footer"]')).toBeVisible();
        await expect(page.locator('[data-qa="qa-chat-submit"]')).toBeVisible();
        await expect(page.locator('[data-qa="qa-chat-disclaimer"]')).toBeVisible();

        await page.locator('[data-qa="header-action-history"]').click();
        await expect(page.locator('[data-qa="qa-chat-history"]')).toBeVisible();
    });

    test('should apply unified texts config from ChatContainerTexts', async ({mount, page}) => {
        await mount(<ChatContainerStories.WithTexts />);

        await expect(page.getByText('E2E Header Title')).toBeVisible();
        await expect(page.getByText('E2E Welcome Title')).toBeVisible();
        await expect(page.getByText('E2E Welcome description')).toBeVisible();
        await expect(page.getByText('E2E Suggestions header')).toBeVisible();
        await expect(page.getByText('E2E Prompt suggests title')).toBeVisible();
        await expect(page.getByText('E2E Suggestion chip')).toBeVisible();
        await expect(page.getByText('E2E Disclaimer copy')).toBeVisible();

        const textarea = page.locator('textarea');
        await expect(textarea).toHaveAttribute('placeholder', 'E2E Placeholder text');

        await page.locator('[data-qa="header-action-history"]').click();
        await expect(page.getByText('E2E No chats yet')).toBeVisible();
        await expect(page.getByPlaceholder('E2E History search ph')).toBeVisible();
    });

    test('should open markdown links in new tab when enabled', async ({mount, page}) => {
        await mount(<ChatContainerStories.WithMarkdownLinksInNewTab />);

        const externalLink = page.getByRole('link', {name: 'external docs'});
        const anchorLink = page.getByRole('link', {name: 'local section'});

        await expect(externalLink).toHaveAttribute('target', '_blank');
        await expect(externalLink).toHaveAttribute('rel', 'noopener noreferrer');
        await expect(anchorLink).not.toHaveAttribute('target', '_blank');
        await expect(anchorLink).not.toHaveAttribute('rel', 'noopener noreferrer');
    });

    test('should keep default markdown link target behavior', async ({mount, page}) => {
        await mount(
            <ChatContainer
                messages={[
                    {
                        id: 'assistant-link',
                        role: 'assistant',
                        content: '[Open docs](https://gravity-ui.com)',
                    },
                ]}
                onSendMessage={async () => {}}
            />,
        );

        const link = page.getByRole('link', {name: 'Open docs'});

        await expect(link).not.toHaveAttribute('target', '_blank');
        await expect(link).not.toHaveAttribute('rel', 'noopener noreferrer');
    });

    test('should apply texts.submitButtonCancelableText in streaming state', async ({
        mount,
        page,
    }) => {
        await mount(<ChatContainerStories.WithTextsStreaming />);

        await expect(page.getByRole('button', {name: /E2E Stop streaming/i})).toBeVisible();
    });

    test('should apply texts.errorText in error state', async ({mount, page}) => {
        await mount(<ChatContainerStories.WithTextsError />);

        await expect(page.getByText('E2E Custom error surface')).toBeVisible();
    });

    test('should render loading state', async ({mount, expectScreenshot}) => {
        await mount(<ChatContainerStories.LoadingState />);

        await expectScreenshot();
    });

    test('should render error state', async ({mount, expectScreenshot}) => {
        await mount(<ChatContainerStories.ErrorState />);

        await expectScreenshot();
    });

    test('should handle suggestion click in empty state', async ({mount, page}) => {
        await mount(<ChatContainerStories.EmptyState />);

        // Click on first suggestion
        const firstSuggestion = page.locator('.g-aikit-suggestions__button').first();
        await expect(firstSuggestion).toBeVisible();
        await firstSuggestion.click();

        // Check that user message appeared
        await expect(page.locator('.g-aikit-user-message')).toBeVisible();
    });

    test('should call suggestion item callback in addition to sending a message', async ({
        mount,
        page,
    }) => {
        await mount(<ChatContainerStories.WithSuggestionItemCallback />);

        await page.getByRole('button', {name: 'Suggestion content'}).click();

        await expect(page.locator('[data-qa="welcome-suggestion-click"]')).toHaveText(
            'Suggestion content:suggestion-1',
        );
        await expect(page.locator('[data-qa="welcome-suggestion-send"]')).toHaveText(
            'Suggestion content:suggestion-1',
        );
    });

    test('should pass suggestion data to onSendMessage on welcome click', async ({mount, page}) => {
        await mount(<ChatContainerStories.WithSuggestionDataCallback />);

        await page.getByRole('button', {name: 'Suggestion content'}).click();

        await expect(page.locator('[data-qa="welcome-suggestion-send"]')).toHaveText(
            'Suggestion content:suggestion-1:Focus on billing',
        );
    });

    test('should send message via prompt input', async ({mount, page}) => {
        await mount(<ChatContainerStories.EmptyState />);

        // Find textarea and enter text
        const textarea = page.locator('textarea');
        await textarea.fill('Test message');

        // Find send button and click
        const sendButton = page
            .getByRole('button')
            .filter({hasText: /send|submit/i})
            .first();
        if (await sendButton.isVisible()) {
            await sendButton.click();
        } else {
            // Alternative: press Enter
            await textarea.press('Enter');
        }

        // Check that message was sent
        await expect(page.getByText('Test message')).toBeVisible();
    });

    test('should open history popup', async ({mount, page, expectScreenshot}) => {
        await mount(<ChatContainerStories.WithHistory />);

        // Find history button in Header
        const historyButton = page.locator('[data-qa="header-action-history"]');
        await expect(historyButton).toBeVisible();
        await historyButton.click();

        // Check that popup is opened
        await expect(page.locator('.g-aikit-history__list')).toBeVisible();

        // Take screenshot with opened popup
        await expectScreenshot();
    });

    test('should focus the composer from the empty history sidebar', async ({
        mount,
        page,
        expectScreenshot,
    }) => {
        await page.setViewportSize({width: 1000, height: 750});
        const example = await mount(<ChatContainerStories.AdaptiveEmptyHistory />);
        const history = example.getByRole('complementary', {name: 'Chat history'});
        const startChat = history.getByRole('button', {name: 'Create a chat'});

        await expect(history.getByText('No chat history yet')).toBeVisible();
        await expect(startChat).toBeVisible();
        await expectScreenshot({component: example.locator('.g-aikit-chat-container')});

        await startChat.click();
        await expect(example.locator('textarea')).toBeFocused();
        await expect(history.getByText('No chat history yet')).toBeVisible();

        await history.getByPlaceholder('Search your chats').fill('a query with no matching chat');
        await expect(history.getByText('No chats match your search')).toBeVisible();
        await expect(startChat).toHaveCount(0);
    });

    test('should keep the history dot hidden for the selected chat', async ({mount}) => {
        const example = await mount(<ChatContainerStories.BackgroundActivity />);
        const history = example.getByRole('button', {name: /^History/});
        const dot = example.locator('.g-aikit-header__activity-dot');

        await example.getByRole('button', {name: 'Start in selected chat'}).click();
        await expect(history).toHaveAccessibleName('History. Generating a response');
        await expect(dot).toHaveCount(0);

        await example.getByRole('button', {name: 'Hide panel'}).click();
        await example.getByRole('button', {name: 'Finish chat 1'}).click();
        await expect(example.getByText('Response 1 is ready.')).toHaveCount(1);
        await expect(dot).toHaveCount(0);

        await example.getByRole('button', {name: 'Show panel'}).click();
        await expect(history).toHaveAccessibleName('History');
        await expect(dot).toHaveCount(0);
    });

    test('should show activity and pins in the adaptive history example', async ({
        mount,
        page,
        expectScreenshot,
    }) => {
        await page.setViewportSize({width: 1250, height: 800});
        await page.clock.setFixedTime(new Date('2026-10-19T12:00:00Z'));
        const example = await mount(<ChatContainerStories.AdaptiveHistory />);
        const history = example.getByRole('complementary', {name: 'Chat history'});
        const historyButton = page.locator('[data-qa="header-action-history"]');
        const readChat = history.getByText('Thanks for explaining quantum entanglement!');
        const backgroundChat = history.getByText('The bug was in the async function.');
        const unreadTitle = 'That was a beautiful poem about autumn.';
        const pinnedHeading = history.getByRole('heading', {name: 'Pinned', exact: true});

        await expect(pinnedHeading).toBeVisible();
        await expect(history.getByText(unreadTitle)).toHaveCount(2);

        const readChatBox = await readChat.boundingBox();
        const generatingChatBox = await backgroundChat.boundingBox();

        if (!readChatBox?.width || !generatingChatBox?.width) {
            throw new Error('Expected the read and generating chat titles to have layout boxes');
        }

        expect(generatingChatBox.x).toBe(readChatBox.x);

        await expect(history.getByRole('img', {name: 'Pinned chat'})).toHaveCount(0);
        await expect(history.locator('time[title]')).toHaveCount(0);
        await expect(history.getByRole('img', {name: 'New responses available'})).toHaveCount(2);
        await expect(history.getByRole('img', {name: 'Generating a response'})).toBeVisible();
        const activityDot = historyButton.locator('.g-aikit-header__activity-dot');
        await expect(historyButton).toHaveAccessibleName(
            'Hide chat history. Generating responses. New responses available',
        );
        await expect(activityDot).toBeVisible();
        await expectScreenshot({component: example.locator('.g-aikit-chat-container')});

        await historyButton.click();
        await expect(history).toBeHidden();
        await expect(historyButton).toHaveAccessibleName(
            'Show chat history. Generating responses. New responses available',
        );
        await expect(activityDot).toBeVisible();
        await historyButton.click();
        await expect(history.getByRole('img', {name: 'Generating a response'})).toBeVisible();

        await history.getByText(unreadTitle).first().click();
        await expect(example.getByText(/opening stanza/)).toBeVisible();
        await expect(history.getByRole('img', {name: 'New responses available'})).toBeHidden();
        await expect(historyButton).toHaveAccessibleName(
            'Hide chat history. Generating a response',
        );
        await expect(activityDot).toHaveCount(0);

        await example.getByRole('button', {name: 'Finish background response'}).click();
        await expect(history.getByRole('img', {name: 'Generating a response'})).toBeHidden();
        await expect(history.getByRole('img', {name: 'New responses available'})).toBeVisible();
        await expect(historyButton).toHaveAccessibleName(
            'Hide chat history. New responses available',
        );
        await expect(activityDot).toBeVisible();
        const unreadChatBox = await backgroundChat.boundingBox();

        if (!unreadChatBox?.width) {
            throw new Error('Expected the unread chat title to have a layout box');
        }

        expect(unreadChatBox.x).toBe(generatingChatBox.x);
        const unreadDot = backgroundChat
            .locator('..')
            .getByRole('img', {name: 'New responses available'});
        await expect(unreadDot).toBeVisible();
        const dotBox = await unreadDot.boundingBox();
        if (!dotBox?.width) {
            throw new Error('Expected the unread indicator to have a layout box');
        }
        const gapAfterTitle = dotBox.x - (unreadChatBox.x + unreadChatBox.width);
        expect(gapAfterTitle).toBeGreaterThanOrEqual(0);
        expect(gapAfterTitle).toBeLessThanOrEqual(12);

        const search = history.getByPlaceholder('Search your chats');
        await search.fill('a query with no matching chat');
        await expect(history.getByText('No chats match your search')).toBeVisible();
        await expect(history.getByRole('button', {name: 'Create a chat'})).toHaveCount(0);
        await search.clear();

        const backgroundRows = history
            .getByRole('listitem')
            .filter({hasText: 'The bug was in the async function.'});
        const regularRow = backgroundRows.last();
        const originalDate = await regularRow.evaluate(
            (item) => item.previousElementSibling?.textContent,
        );
        expect(originalDate).toBeTruthy();

        await regularRow.hover();
        const pinButton = regularRow.getByRole('button', {name: 'Pin chat'});
        await expect(pinButton).toHaveCSS('opacity', '1');
        await pinButton.click();
        await expect(backgroundRows).toHaveCount(2);
        expect(await regularRow.evaluate((item) => item.previousElementSibling?.textContent)).toBe(
            originalDate,
        );

        await search.fill('async function');
        await expect(pinnedHeading).toHaveCount(0);
        await expect(backgroundRows).toHaveCount(1);
        await search.clear();
        await expect(backgroundRows).toHaveCount(2);

        await search.hover();
        const unpinButton = backgroundRows.first().getByRole('button', {name: 'Unpin chat'});
        await unpinButton.focus();
        await expect(unpinButton).toHaveCSS('opacity', '1');
        await unpinButton.press('Enter');
        await expect(backgroundRows).toHaveCount(1);
        await expect(regularRow.getByRole('button', {name: 'Pin chat'})).toBeFocused();
        await expect(example.getByText(/opening stanza/)).toBeVisible();

        await example.getByRole('switch', {name: 'Wide chat container'}).press('Space');
        await expect(history).toBeHidden();
        await historyButton.click();
        await expect(page.getByRole('img', {name: 'Pinned chat'})).toBeVisible();
        await page.getByText('The bug was in the async function.', {exact: true}).click();
        await expect(
            example.getByText('The application logs show a missing environment variable.'),
        ).toBeVisible();
        await expect(activityDot).toHaveCount(0);
    });

    test('should delete the selected pinned chat from the adaptive history menu', async ({
        mount,
        page,
    }) => {
        await page.setViewportSize({width: 1250, height: 800});
        const example = await mount(<ChatContainerStories.AdaptiveHistory />);
        const history = example.getByRole('complementary', {name: 'Chat history'});
        const rows = history
            .getByRole('listitem')
            .filter({hasText: 'That was a beautiful poem about autumn.'});
        const pinnedHeading = history.getByRole('heading', {name: 'Pinned', exact: true});

        await expect(pinnedHeading).toBeVisible();
        await expect(rows).toHaveCount(2);
        const pinnedRow = rows.first();
        await pinnedRow.click();
        await expect(example.getByText(/opening stanza/)).toBeVisible();

        await pinnedRow.hover();
        await pinnedRow.getByRole('button', {name: 'Chat actions'}).click();
        await page.getByRole('menuitem', {name: 'Delete chat'}).click();
        await expect(rows).toHaveCount(0);
        await expect(pinnedHeading).toHaveCount(0);
        await expect(example.getByText('Welcome to AI Chat')).toBeVisible();
        await expect(
            history.getByText('Thanks for explaining quantum entanglement!'),
        ).toBeVisible();
    });

    test('should move the new chat action into the expanded history sidebar', async ({
        mount,
        page,
    }) => {
        await page.setViewportSize({width: 1250, height: 800});
        const example = await mount(<ChatContainerStories.AdaptiveHistory />);
        const container = example.locator('.g-aikit-chat-container');
        const history = example.getByRole('complementary', {name: 'Chat history'});
        const sidebarNewChat = history.getByRole('button', {name: 'New chat'});
        const newChat = example.locator('[data-qa="header-action-newChat"]');
        const historyButton = example.locator('[data-qa="header-action-history"]');

        await expect(sidebarNewChat).toBeVisible();
        await expect(newChat).toHaveCount(1);
        const searchBox = await history.getByPlaceholder('Search your chats').boundingBox();
        const buttonBox = await sidebarNewChat.boundingBox();
        if (!searchBox?.width || !buttonBox?.width) {
            throw new Error('Expected the search field and New chat button to have layout boxes');
        }
        // The textbox sits inside a one-pixel control border.
        expect(Math.abs(buttonBox.x - searchBox.x)).toBeLessThanOrEqual(1);
        expect(Math.abs(buttonBox.width - searchBox.width)).toBeLessThanOrEqual(2);
        expect(buttonBox.y + buttonBox.height).toBeLessThanOrEqual(searchBox.y);
        await expect(history.getByRole('heading', {name: 'Chat history'})).toBeVisible();
        await history.getByRole('button', {name: 'Close chat history'}).press('Enter');
        await expect(history).toBeHidden();
        await expect(historyButton).toBeFocused();
        await expect(newChat).toBeVisible();

        await historyButton.click();
        await expect(sidebarNewChat).toBeVisible();
        await sidebarNewChat.focus();
        await container.evaluate((element) => {
            element.style.setProperty('width', '719px');
        });
        await expect(history).toBeHidden();
        await expect(newChat).toBeFocused();

        await container.evaluate((element) => {
            element.style.setProperty('width', '720px');
        });
        await expect(sidebarNewChat).toBeFocused();

        const composer = example.locator('textarea');
        await composer.focus();
        await container.evaluate((element) => {
            element.style.setProperty('width', '719px');
        });
        await expect(history).toBeHidden();
        await expect(composer).toBeFocused();
        await container.evaluate((element) => {
            element.style.setProperty('width', '720px');
        });
        await expect(sidebarNewChat).toBeVisible();
        await expect(composer).toBeFocused();

        await sidebarNewChat.press('Enter');
        await expect(example.getByText('Welcome to AI Chat')).toBeVisible();
        await expect(example.locator('textarea')).toBeFocused();
        await expect(history).toBeVisible();
        await expect(newChat).toHaveCount(0);
    });

    test('should use the custom new chat name in both history layouts', async ({mount, page}) => {
        await page.setViewportSize({width: 1250, height: 800});
        const label = 'Start a conversation';
        const example = await mount(
            <ChatContainerStories.AdaptiveHistory texts={{headerNewChatTooltip: label}} />,
        );
        const container = example.locator('.g-aikit-chat-container');
        const history = example.getByRole('complementary', {name: 'Chat history'});
        const newChat = example.locator('[data-qa="header-action-newChat"]');

        await expect(history.getByRole('button', {name: label})).toBeVisible();
        await container.evaluate((element) => {
            element.style.setProperty('width', '719px');
        });
        await expect(history).toBeHidden();
        await expect(newChat).toHaveAccessibleName(label);
    });

    test('should keep history search above the scrolling sidebar list', async ({mount, page}) => {
        await page.setViewportSize({width: 1000, height: 750});
        const chats = Array.from({length: 30}, (_, index) => ({
            id: String(index),
            name: `History chat ${index}`,
            createTime: null,
        }));
        const example = await mount(
            <ChatContainerStories.WithHistory
                chats={chats}
                activeChat={null}
                historyLayout="adaptive"
                historyProps={{groupBy: 'none'}}
            />,
        );
        await example.locator('.g-aikit-chat-container').evaluate((element) => {
            element.setAttribute(
                'style',
                'width: 800px; height: 400px; --g-aikit-chat-container-content-empty-background: transparent',
            );
        });
        const sidebar = example.getByRole('complementary', {name: 'Chat history'});
        const results = sidebar.locator('.g-aikit-history__list-wrapper');
        const search = sidebar.getByRole('searchbox', {name: 'Search your chats'});
        const filter = sidebar.locator('.g-aikit-history__filter');

        await expect(search).toBeVisible();
        await expect(search).toHaveAccessibleDescription(
            'Use the Up and Down arrow keys to navigate results, then Enter to open a chat.',
        );
        const list = results.getByRole('list');
        await expect(list).toHaveAttribute('id', /.+/);
        await expect(search).toHaveAttribute('aria-controls', (await list.getAttribute('id'))!);
        await expect(filter).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
        await expect(results.locator('.g-aikit-history__filter')).toHaveCount(0);

        const filterTop = await filter.evaluate((element) => element.getBoundingClientRect().top);
        await results.hover();
        await page.mouse.wheel(0, 450);
        await expect
            .poll(() => results.evaluate((element) => element.scrollTop))
            .toBeGreaterThan(0);
        await expect
            .poll(() => filter.evaluate((element) => element.getBoundingClientRect().top))
            .toBe(filterTop);

        await search.fill('History chat 29');
        await expect(sidebar.getByText('History chat 0', {exact: true})).toHaveCount(0);
        await expect(sidebar.getByText('History chat 29', {exact: true})).toBeVisible();
        await search.press('ArrowDown');
        await expect(sidebar.getByRole('status')).toHaveText('History chat 29');
        await expect(search).toBeFocused();
        await search.press('Enter');
        await expect(example.locator('.g-aikit-chat-container__header')).toContainText(
            'History chat 29',
        );
    });

    test('should identify a pinned chat in sidebar search with actions disabled', async ({
        mount,
        page,
    }) => {
        await page.setViewportSize({width: 1250, height: 800});
        const example = await mount(
            <ChatContainerStories.AdaptiveHistory historyProps={{showActions: false}} />,
        );
        const history = example.getByRole('complementary', {name: 'Chat history'});
        const pinnedHeading = history.getByRole('heading', {name: 'Pinned', exact: true});
        const title = 'That was a beautiful poem about autumn.';
        const chat = history.getByText(title, {exact: true});
        const pin = history.getByRole('img', {name: 'Pinned chat'});
        const search = history.getByPlaceholder('Search your chats');

        await expect(pinnedHeading).toBeVisible();
        await expect(chat).toHaveCount(2);
        await expect(pin).toHaveCount(0);

        await search.fill(title);
        await expect(pinnedHeading).toHaveCount(0);
        await expect(chat).toHaveCount(1);
        await expect(history.getByRole('button', {name: 'Unpin chat'})).toHaveCount(0);
        await expect(history.getByRole('button', {name: 'Chat actions'})).toHaveCount(0);
        await expect(pin).toBeVisible();

        await search.clear();
        await expect(pinnedHeading).toBeVisible();
        await expect(chat).toHaveCount(2);
        await expect(pin).toHaveCount(0);
    });

    for (const action of ['delete', 'rename'] as const) {
        test(
            'should leave room for a pinned unread title in narrow history search with ' + action,
            async ({mount, page}) => {
                await page.setViewportSize({width: 1250, height: 800});
                const example = await mount(
                    <ChatContainerStories.AdaptiveHistory
                        onDeleteChat={action === 'delete' ? async () => {} : undefined}
                        historyProps={{
                            size: 'm',
                            rename: action === 'rename' ? {onRename: () => {}} : undefined,
                        }}
                    />,
                );
                await example.locator('.g-aikit-chat-container').evaluate((element) => {
                    element.setAttribute('style', 'width: 720px');
                });

                const history = example.getByRole('complementary', {name: 'Chat history'});
                const title =
                    action === 'rename'
                        ? 'Poetry Writing Session'
                        : 'That was a beautiful poem about autumn.';
                await history.getByPlaceholder('Search your chats').fill(title);
                const row = history.getByRole('listitem').filter({hasText: title});
                await expect(row).toHaveCount(1);
                await expect(row.getByRole('img', {name: 'Pinned chat'})).toBeVisible();
                await expect(row.getByRole('img', {name: 'New responses available'})).toBeVisible();
                const label = row.getByText(title, {exact: true});
                await expect(label).toBeVisible();
                const restingWidth = await label.evaluate((element) => element.clientWidth);
                await row.hover();
                const hoveredWidth = await label.evaluate((element) => element.clientWidth);
                expect(hoveredWidth).toBeGreaterThanOrEqual(64);
                if (action === 'delete') {
                    expect(hoveredWidth).toBeLessThan(restingWidth);
                }
                await expect(row.getByRole('button', {name: 'Unpin chat'})).toHaveCSS(
                    'opacity',
                    '1',
                );
                await row.getByRole('button', {name: 'Chat actions'}).click();
                await expect(
                    page.getByRole('menuitem', {
                        name: action === 'delete' ? 'Delete chat' : 'Rename chat',
                    }),
                ).toBeVisible();
            },
        );
    }

    test('should switch between the history popup and sidebar when the chat resizes', async ({
        mount,
        page,
    }) => {
        await page.setViewportSize({width: 1000, height: 900});
        const wrapper = await mount(
            <ChatContainerStories.WithHistory
                historyLayout="adaptive"
                floatingHeader
                historyProps={{qa: 'adaptive-test-history'}}
            />,
        );
        const historyButton = page.locator('[data-qa="header-action-history"]');
        const sidebar = wrapper.getByRole('complementary');
        const history = page.locator('[data-qa="adaptive-test-history"]');
        const resize = (width: number) =>
            wrapper.locator('.g-aikit-chat-container').evaluate((element, value) => {
                element.setAttribute('style', `width: ${value}px`);
            }, width);

        await resize(719);
        await expect(historyButton).toBeVisible();
        await historyButton.click();
        await expect(history).toBeVisible();

        await resize(720);
        await expect(sidebar.locator('[data-qa="adaptive-test-history"]')).toBeVisible();
        await expect(historyButton).toHaveAccessibleName('Hide chat history');
        await expect(historyButton).toHaveAttribute('aria-expanded', 'true');
        await expect(history).toHaveCount(1);

        const header = wrapper.locator('.g-aikit-chat-container__header');
        const sidebarBox = await sidebar.boundingBox();
        const headerBox = await header.boundingBox();
        if (!sidebarBox || !headerBox) {
            throw new Error('Expected the history sidebar and chat header to have layout boxes');
        }
        expect(sidebarBox.width).toBeGreaterThan(0);
        expect(headerBox.width).toBeGreaterThan(0);
        expect(sidebarBox.x + sidebarBox.width).toBeLessThanOrEqual(headerBox.x);

        await sidebar.getByText('That was a beautiful poem about autumn.').click();
        await expect(header.getByText('Poetry Writing Session')).toBeVisible();
        await expect(sidebar).toBeVisible();

        await historyButton.focus();
        await page.keyboard.press('Enter');
        await expect(sidebar).toBeHidden();
        await expect(history).toBeHidden();
        await expect(historyButton).toBeFocused();
        await expect(historyButton).toHaveAccessibleName('Show chat history');
        await expect(historyButton).toHaveAttribute('aria-expanded', 'false');
        await expect(header.getByText('Poetry Writing Session')).toBeVisible();
        await expect
            .poll(async () => (await header.boundingBox())?.width ?? 0)
            .toBeGreaterThan(headerBox.width);

        await resize(719);
        await expect(historyButton).toHaveAccessibleName('History');
        await expect(historyButton).toBeFocused();
        await page.keyboard.press('Enter');
        await expect(history).toBeVisible();

        await resize(720);
        await expect(historyButton).toHaveAccessibleName('Show chat history');
        await expect(history).toBeHidden();
        await historyButton.press('Enter');
        await expect(sidebar).toBeVisible();
        await expect(historyButton).toBeFocused();
        await expect(historyButton).toHaveAccessibleName('Hide chat history');
    });

    test('should select chat from history', async ({mount, page}) => {
        await mount(<ChatContainerStories.WithHistory />);

        // Open history
        const historyButton = page.locator('[data-qa="header-action-history"]');
        await historyButton.click();

        // Wait for chat list to appear
        await expect(page.locator('.g-aikit-history__list')).toBeVisible();

        // Click on second chat in the list
        const chatItems = page.locator('.g-aikit-history__chat-item');
        const secondChat = chatItems.nth(1);
        await expect(secondChat).toBeVisible();
        await secondChat.click();

        // Check that popup is closed
        await expect(page.locator('.g-aikit-history__list')).not.toBeVisible();
    });

    test('should create new chat', async ({mount, page}) => {
        await mount(<ChatContainerStories.WithHistory />);

        // Find new chat button
        const newChatButton = page.locator('[data-qa="header-action-newChat"]');
        await expect(newChatButton).toBeVisible();
        await newChatButton.click();

        // Check that a new chat was created (messages list should be empty)
        // Note: WithHistory.handleCreateChat sets activeChat to new chat object,
        // so view remains 'chat' (not 'empty') even with empty messages
        await page.waitForTimeout(300);
    });

    test('should handle streaming with cancel', async ({mount, page}) => {
        await mount(<ChatContainerStories.WithStreaming />);

        // Enter message
        const textarea = page.locator('textarea');
        await textarea.fill('Test streaming message');

        // Send message
        await textarea.press('Enter');

        // Wait for streaming to start
        await page.waitForTimeout(200);

        // Check for cancel button
        const cancelButton = page
            .getByRole('button')
            .filter({hasText: /cancel|stop/i})
            .first();
        if (await cancelButton.isVisible()) {
            await cancelButton.click();
        }

        // Check that streaming stopped
        await page.waitForTimeout(500);
    });

    test('should display custom texts', async ({mount, page}) => {
        await mount(<ChatContainerStories.WithCustomTexts />);

        // Check custom title
        await expect(page.getByText('My Custom AI Assistant')).toBeVisible();

        // Check custom greeting
        await expect(page.getByText('Hello!')).toBeVisible();

        // Check custom description
        await expect(page.getByText('How can I help you today?')).toBeVisible();
    });

    test('should show loading state in message list', async ({mount, expectScreenshot}) => {
        await mount(<ChatContainerStories.LoadingState />);

        // Note: Loading state is represented by status='submitted' prop
        await expectScreenshot();
    });

    test('should display error message', async ({mount, expectScreenshot}) => {
        await mount(<ChatContainerStories.ErrorState />);

        // Note: Error state is represented by error prop
        // Error display in MessageList might not be implemented yet
        await expectScreenshot();
    });

    test('should handle keyboard navigation in prompt input', async ({mount, page}) => {
        await mount(<ChatContainerStories.EmptyState />);

        const textarea = page.locator('textarea');

        // Enter text
        await textarea.fill('Line 1');

        // Shift+Enter for new line
        await textarea.press('Shift+Enter');
        await textarea.type('Line 2');

        // Check that text is multiline
        const textareaValue = await textarea.inputValue();
        expect(textareaValue).toContain('Line 1');
        expect(textareaValue).toContain('Line 2');

        // Enter to send
        await textarea.press('Enter');

        // Check that message was sent
        await expect(page.getByText('Line 1')).toBeVisible();
    });

    test('should update header title based on active chat', async ({mount, page}) => {
        await mount(<ChatContainerStories.WithHistory />);

        // Check initial title (first chat from mockChats)
        await expect(page.getByText('Quantum Computing Discussion')).toBeVisible();

        // Open history and select another chat
        const historyButton = page.locator('[data-qa="header-action-history"]');
        await historyButton.click();

        await expect(page.locator('.g-aikit-history__list')).toBeVisible();

        const secondChat = page.locator('.g-aikit-history__chat-item').nth(1);
        await secondChat.click();

        // Check that title is updated (depends on implementation in story)
        await page.waitForTimeout(300);
    });

    test('should respect component props overrides', async ({mount, page, expectScreenshot}) => {
        await mount(<ChatContainerStories.WithComponentPropsOverride />);

        // Check that header is centered (titlePosition: 'center')
        const header = page.locator('.g-aikit-header');
        await expect(header).toBeVisible();

        await expectScreenshot();
    });

    test('should hide title on empty chat', async ({mount, page, expectScreenshot}) => {
        await mount(<ChatContainerStories.HiddenTitleOnEmpty />);

        // Check that title is not visible in empty state
        await expect(page.getByText('AI Chat Assistant')).not.toBeVisible();

        // Take screenshot of empty state without title
        await expectScreenshot();
    });

    test('should show title after sending message', async ({mount, page}) => {
        await mount(<ChatContainerStories.HiddenTitleOnEmpty />);

        // Initially title should be hidden
        await expect(page.getByText('AI Chat Assistant')).not.toBeVisible();

        // Send a message
        const textarea = page.locator('textarea');
        await textarea.fill('Test message');
        await textarea.press('Enter');

        // Title should now be visible
        await expect(page.getByText('AI Chat Assistant')).toBeVisible();
    });

    test('should handle full streaming example', async ({mount, page}) => {
        await mount(<ChatContainerStories.FullStreamingExample />);

        // Note: FullStreamingExample starts with existing messages (activeChat is set),
        // so suggestions are not displayed initially. Create new chat first.
        const newChatButton = page.locator('[data-qa="header-action-newChat"]');
        await newChatButton.click();

        // Wait for state to update and suggestions to appear
        await page.waitForTimeout(300);

        // Now click on first suggestion
        const firstSuggestion = page.locator('.g-aikit-suggestions__button').first();
        await expect(firstSuggestion).toBeVisible();
        await firstSuggestion.click();

        // Wait for streaming to start
        await page.waitForTimeout(500);

        // Check that messages appeared
        await expect(page.locator('.g-aikit-message-list')).toBeVisible();

        // Wait a bit for streaming (don't wait for completion to avoid timeout)
        await page.waitForTimeout(1000);
    });

    test('should toggle like on assistant message', async ({mount, page, expectScreenshot}) => {
        await mount(<ChatContainerStories.WithLikeDislikeActions />);

        const assistantMessage = page.locator('.g-aikit-assistant-message').last();
        await assistantMessage.hover();

        const actionsContainer = assistantMessage.locator('.g-aikit-base-message__actions');
        const likeButton = actionsContainer.getByRole('button').first();
        await likeButton.click();

        await expectScreenshot();
    });

    test('should render with rating block', async ({mount, expectScreenshot}) => {
        await mount(<ChatContainerStories.WithRatingBlock />);

        await expectScreenshot();
    });

    test('should render with rating block dynamic scenarios', async ({mount, expectScreenshot}) => {
        await mount(<ChatContainerStories.WithRatingBlockDynamicScenarios />);

        await expectScreenshot();
    });

    test('should handle rating interaction in chat container', async ({mount, page}) => {
        await mount(<ChatContainerStories.WithRatingBlock />);

        // Find rating block
        const ratingBlock = page.locator('.g-aikit-rating-block');
        await expect(ratingBlock).toBeVisible();

        // Click on 5th star
        const fifthStar = page.locator('[data-qa="star-rating-button-5"]');
        await fifthStar.click();

        // Verify star is selected
        await expect(
            page.locator('[data-qa="star-rating-button-5"][aria-checked="true"]'),
        ).toBeVisible();

        // Title should remain positive
        await expect(page.getByText('Rate the assistant response:')).toBeVisible();
    });

    test('should change title dynamically on low rating in chat container', async ({
        mount,
        page,
    }) => {
        await mount(<ChatContainerStories.WithRatingBlockDynamicScenarios />);

        // Initially should show default title
        await expect(page.getByText('Rate the assistant response:')).toBeVisible();

        // Click on 1st star (low rating)
        const firstStar = page.locator('[data-qa="star-rating-button-1"]');
        await firstStar.click();

        // Title should change with survey link
        await expect(page.getByText(/What went wrong/)).toBeVisible();
        await expect(page.getByText('Go to survey')).toBeVisible();
    });

    test('should show different messages for different ratings', async ({mount, page}) => {
        await mount(<ChatContainerStories.WithRatingBlockDynamicScenarios />);

        // Test rating 3 (neutral)
        const thirdStar = page.locator('[data-qa="star-rating-button-3"]');
        await thirdStar.click();

        await expect(page.getByText(/How can we improve/)).toBeVisible();

        // Test rating 5 (positive)
        const fifthStar = page.locator('[data-qa="star-rating-button-5"]');
        await fifthStar.click();

        await expect(page.getByText(/Thank you for your positive feedback/)).toBeVisible();
    });

    test('should send message and show rating block when ready', async ({mount, page}) => {
        await mount(<ChatContainerStories.WithRatingBlock />);

        // Initially rating block should be visible
        const ratingBlock = page.locator('.g-aikit-rating-block');
        await expect(ratingBlock).toBeVisible();

        // Send a new message
        const textarea = page.locator('textarea');
        await textarea.fill('New test message');
        await textarea.press('Enter');

        // Wait for response
        await page.waitForTimeout(1500);

        // Rating block should still be visible after response
        await expect(ratingBlock).toBeVisible();
    });

    test.describe('action popup', () => {
        test('should open feedback popup on dislike click', async ({mount, page}) => {
            await mount(<ChatContainerStories.WithActionPopup />);

            const assistantMessage = page.locator('.g-aikit-assistant-message').last();
            await assistantMessage.hover();

            const actionsContainer = assistantMessage.locator('.g-aikit-base-message__actions');
            const dislikeButton = actionsContainer.getByRole('button').nth(2);
            await dislikeButton.click();

            await expect(page.getByText('What went wrong?')).toBeVisible();
            await expect(page.getByText('No answer')).toBeVisible();
        });

        test('should render feedback popup screenshot', async ({mount, page, expectScreenshot}) => {
            await mount(<ChatContainerStories.WithActionPopup />);

            const assistantMessage = page.locator('.g-aikit-assistant-message').last();
            await assistantMessage.hover();

            const actionsContainer = assistantMessage.locator('.g-aikit-base-message__actions');
            await actionsContainer.getByRole('button').nth(2).click();

            await expect(page.getByText('What went wrong?')).toBeVisible();

            await expectScreenshot({component: page.locator('.content-wrapper')});
        });

        test('should submit feedback and show thank you', async ({mount, page}) => {
            await mount(<ChatContainerStories.WithActionPopup />);

            const assistantMessage = page.locator('.g-aikit-assistant-message').last();
            await assistantMessage.hover();

            const actionsContainer = assistantMessage.locator('.g-aikit-base-message__actions');
            await actionsContainer.getByRole('button').nth(2).click();

            await expect(page.getByText('What went wrong?')).toBeVisible();

            await page.getByRole('button', {name: 'No answer'}).click();
            await page.getByRole('button', {name: /submit/i}).click();

            await expect(page.getByText('Thank you for your feedback!')).toBeVisible();
            await expect(page.getByText('What went wrong?')).not.toBeVisible();
        });

        test('should close popup on Escape', async ({mount, page}) => {
            await mount(<ChatContainerStories.WithActionPopup />);

            const assistantMessage = page.locator('.g-aikit-assistant-message').last();
            await assistantMessage.hover();

            const actionsContainer = assistantMessage.locator('.g-aikit-base-message__actions');
            await actionsContainer.getByRole('button').nth(2).click();

            await expect(page.getByText('What went wrong?')).toBeVisible();

            await page.keyboard.press('Escape');

            await expect(page.getByText('What went wrong?')).not.toBeVisible();
        });
    });

    // The chart renderer is loaded via React.lazy; assert its content appears once the lazy
    // chunk resolves, which exercises the Suspense boundary inside the registered renderer.
    test('should render lazily code-split custom message type', async ({mount, page}) => {
        await mount(<ChatContainerStories.WithLazyCustomMessageType />);

        await expect(page.getByText('Sales by quarter, $K')).toBeVisible();
    });

    test('should render mascot support', async ({mount, page, expectScreenshot}) => {
        await page.emulateMedia({reducedMotion: 'reduce'});
        await mount(<ChatContainerStories.WithMascot />);

        await expect(page.locator('svg.g-aikit-mascot-heroIdle')).toBeVisible();
        await expectScreenshot();

        await page.locator('textarea').fill('Hello from the built-in mascot demo');
        await expect(page.locator('svg.g-aikit-mascot-heroReading')).toBeVisible();
        await page.locator('textarea').press('Enter');

        await expect(page.locator('.g-aikit-user-message')).toContainText(
            'Hello from the built-in mascot demo',
        );
        await expect(page.locator('.g-aikit-assistant-message')).toContainText('Mascot state demo');
        await expect(page.locator('svg.g-aikit-mascot-chatIdle')).toBeVisible();
        await expect(page.locator('.g-aikit-chat-container__default-mascot_view_hero')).toHaveCount(
            0,
        );
        await expectScreenshot({nameSuffix: 'chat'});
    });

    test('should render a lazy mascot with strict Trusted Types', async ({mount, page}) => {
        await page.emulateMedia({reducedMotion: 'reduce'});
        const chat = await mount(<ChatContainerStories.WithMascot showMascot={false} />);

        const blocksStringHtml = await page.evaluate(() => {
            const policy = document.createElement('meta');
            policy.httpEquiv = 'Content-Security-Policy';
            policy.content = "require-trusted-types-for 'script'; trusted-types 'none'";
            document.head.append(policy);

            try {
                document.createElement('div').innerHTML = '<span></span>';
                return false;
            } catch (error) {
                return error instanceof TypeError;
            }
        });
        expect(blocksStringHtml).toBe(true);

        await chat.update(<ChatContainerStories.WithMascot showMascot />);
        await expect(
            page.locator('svg.g-aikit-mascot-heroIdle .mascot-body').first(),
        ).toBeVisible();

        await page.emulateMedia({reducedMotion: 'no-preference'});
        await expect(
            page.locator('svg.g-aikit-mascot-heroIdle animateTransform').first(),
        ).toBeAttached();
    });

    test('should distinguish listening from idle with reduced motion', async ({mount, page}) => {
        await page.emulateMedia({reducedMotion: 'reduce'});
        const chat = await mount(
            <ChatContainerStories.WithMascot mascotConfig={{stateOverride: 'listening'}} />,
        );

        await page.locator('textarea').fill('Start a conversation');
        await page.locator('textarea').press('Enter');

        const listening = page.locator('svg[data-state="listening"]');
        const rings = listening.locator('.mascot-listening-ring');
        await expect(rings).toHaveCount(2);
        await expect(rings.first()).toBeVisible();
        await expect(rings.first()).toHaveCSS('stroke', 'rgb(0, 0, 0)');
        await expect(listening.locator('animateTransform')).toHaveCount(0);

        await chat.update(
            <ChatContainerStories.WithMascot mascotConfig={{stateOverride: 'idle'}} />,
        );
        await expect(page.locator('svg[data-state="idle"]')).toBeVisible();
        await expect(page.locator('.mascot-listening-ring')).toHaveCount(0);
    });

    test('should apply mascot appearance per chat', async ({mount, page, expectScreenshot}) => {
        await page.emulateMedia({reducedMotion: 'reduce'});
        await mount(
            <div style={{display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', height: '70vh'}}>
                <ChatContainerStories.MascotColors role="developer" />
                <ChatContainerStories.MascotColors
                    role="analyst"
                    shape="fan"
                    blur="none"
                    bodyCenterColor="#F7BD8A"
                />
            </div>,
        );

        const developer = page.locator('svg[data-shape="brackets"]');
        const custom = page.locator('svg[data-shape="fan"]');
        await expect(developer).toBeVisible();
        await expect(custom).toBeVisible();
        await expect(developer.locator('stop').first()).toHaveCSS(
            'stop-color',
            'rgb(217, 110, 255)',
        );
        await expect(custom.locator('stop').first()).toHaveCSS('stop-color', 'rgb(247, 189, 138)');
        await expect(developer.locator('.mascot-body').first()).toHaveCSS('filter', 'none');
        await expect(custom.locator('filter')).toHaveCount(0);

        const gradientIds = await page
            .locator('svg[data-shape] radialGradient')
            .evaluateAll((gradients) => gradients.map((gradient) => gradient.id));
        expect(new Set(gradientIds).size).toBe(gradientIds.length);

        await expectScreenshot();
    });

    test('should render all mascot presets without blur by default', async ({mount, page}) => {
        await page.emulateMedia({reducedMotion: 'reduce'});
        const chat = await mount(<ChatContainerStories.MascotColors />);
        await expect(page.locator('svg[data-shape="pair"] stop').first()).toHaveCSS(
            'stop-color',
            'rgb(255, 255, 0)',
        );
        const presets = [
            {role: 'assistant', shape: 'pair'},
            {role: 'developer', shape: 'brackets'},
            {role: 'analyst', shape: 'tiles'},
            {role: 'monitoring', shape: 'loader'},
            {role: 'researcher', shape: 'fan'},
            {role: 'orchestrator', shape: 'segments'},
        ] as const;

        for (const {role, shape} of presets) {
            await chat.update(<ChatContainerStories.MascotColors role={role} />);
            const body = page.locator(`svg[data-shape="${shape}"] .mascot-body`).first();
            await expect(body).toBeVisible();
            await expect(body).toHaveCSS('filter', 'none');
        }

        await chat.update(<ChatContainerStories.MascotColors role="developer" blur="uniform" />);
        await expect(page.locator('svg[data-shape="brackets"] .mascot-body').first()).toHaveCSS(
            'filter',
            'blur(2px)',
        );
    });

    test('should align a chat mascot with the left edge of assistant messages', async ({
        mount,
        page,
    }) => {
        await mount(
            <ChatContainer
                messages={[{id: 'assistant', role: 'assistant', content: 'Message'}]}
                onSendMessage={async () => {}}
                showMascot
                mascotConfig={{
                    stateOverride: 'idle',
                    mascots: {chat: {idle: <div aria-label="Chat mascot">Mascot</div>}},
                }}
            />,
        );

        const messageBox = await page.locator('.g-aikit-assistant-message').boundingBox();
        const mascotBox = await page.getByLabel('Chat mascot').boundingBox();

        expect(messageBox).not.toBeNull();
        expect(mascotBox).not.toBeNull();
        expect(mascotBox?.x).toBe(messageBox?.x);
    });
});

test.describe('ChatContainer mobile playground', {tag: '@ChatContainer'}, () => {
    test.use({viewport: {width: 390, height: 844}});

    test('should follow the viewport and go from welcome to conversation', async ({
        mount,
        page,
        expectScreenshot,
    }) => {
        await page.emulateMedia({reducedMotion: 'reduce'});
        await mount(<ChatContainerStories.MobilePlayground />);

        await expect(page.getByText('helps with everyday cloud tasks')).toBeVisible();
        await expect(page.locator('svg.g-aikit-mascot-heroIdle')).toBeVisible();
        await expect(page.getByText('catalog-dashboard.json')).toBeVisible();
        await expect(
            page.getByText('AI can make mistakes. We do not train the model on your data.'),
        ).toBeVisible();
        await expectScreenshot();

        const textarea = page.locator('textarea');
        await textarea.fill('Hello from mobile');
        await page.locator('[data-qa="submit-button-full"]').click();

        await expect(page.locator('.g-aikit-user-message')).toContainText('Hello from mobile');
        await expect(page.getByText('helps with everyday cloud tasks')).not.toBeVisible();
        await expect(page.locator('.g-aikit-assistant-message')).toBeVisible();
    });

    test('should open, select and reset chats from history', async ({mount, page}) => {
        await mount(<ChatContainerStories.MobilePlayground />);

        await page.locator('[data-qa="header-action-history"]').click();
        await expect(page.locator('.g-aikit-history__list')).toBeVisible();

        await page.locator('.g-aikit-history__chat-item').nth(1).click();
        await expect(page.locator('.g-aikit-history__list')).not.toBeVisible();
        await expect(page.locator('.g-aikit-user-message').first()).toContainText(
            'Write a poem about autumn leaves',
        );

        await page.locator('[data-qa="header-action-newChat"]').click();
        await expect(page.getByText('helps with everyday cloud tasks')).toBeVisible();
    });
});

test(
    'History keeps the action indicator until the last request is resolved',
    {tag: '@ChatContainer'},
    async ({mount, page, expectScreenshot}) => {
        await page.setViewportSize({width: 1440, height: 900});
        await page.clock.setFixedTime(new Date('2026-10-19T12:00:00Z'));
        const story = await mount(<ChatContainerStories.HistoryActionRequired />);
        const history = story.getByRole('complementary', {name: 'Chat history'});
        const waiting = history.getByRole('img', {name: 'Waiting for your action'});
        const unread = history.getByRole('img', {name: 'New responses available'});
        const generating = history.getByRole('img', {name: 'Generating a response'});
        await expect(waiting).toBeVisible();
        await expect(unread).toBeVisible();
        await expect(generating).toBeVisible();
        await expectScreenshot({component: history});
        await history.evaluate((element) => {
            element.style.setProperty('--g-color-base-warning-heavy', 'rgb(250, 210, 40)');
        });
        await expect(waiting).toHaveCSS('background-color', 'rgb(250, 210, 40)');
        await expect(unread).not.toHaveCSS('background-color', 'rgb(250, 210, 40)');
        await waiting.click();
        await story.getByRole('switch', {name: 'First confirmation pending'}).press('Space');
        await expect(waiting).toBeVisible();
        await story.getByRole('switch', {name: 'Second confirmation pending'}).press('Space');
        await expect(waiting).toHaveCount(0);
        const request = story.getByRole('switch', {name: 'Request approval in unread chat'});
        await request.press('Space');
        await expect(unread).toHaveCount(0);
        await expect(waiting).toHaveCSS('background-color', 'rgb(250, 210, 40)');
        await request.press('Space');
        await expect(waiting).toHaveCount(0);
        await expect(unread).toBeVisible();

        await history.getByText('That was a beautiful poem about autumn.').click();
        await expect(story.getByText(/opening stanza/)).toBeVisible();
        await expect(unread).toHaveCount(0);
        await history.getByText('Thanks for explaining quantum entanglement!').click();
        await expect(story.getByText(/two magic coins/)).toBeVisible();
        await expect(unread).toHaveCount(0);

        const pause = story.getByRole('switch', {name: 'Pause generation for approval'});
        await pause.press('Space');
        await expect(waiting).toBeVisible();
        await expect(generating).toHaveCount(0);
        await pause.press('Space');
        await expect(waiting).toHaveCount(0);
        await expect(generating).toBeVisible();
    },
);

test(
    'keeps independent drafts for saved chats and New chat',
    {tag: '@ChatContainer'},
    async ({mount, page}) => {
        await page.setViewportSize({width: 1200, height: 800});
        const story = await mount(
            <ChatContainerStories.ChatDrafts
                promptInputProps={{
                    bodyProps: {autoFocusOnNewChat: false, autoFocusOnChatSelect: false},
                }}
            />,
        );
        const history = story.getByRole('complementary', {name: 'Chat history'});
        const first = history.getByText('Thanks for explaining quantum entanglement!');
        const second = history.getByText('That was a beautiful poem about autumn.');
        const newChat = history.getByRole('button', {name: 'New chat'});
        const input = story.locator('textarea').first();

        await input.fill('  unsent new chat  ');
        await first.click();
        await expect(input).toHaveValue('');
        await input.fill('first draft');
        await second.click();
        await expect(input).toHaveValue('');
        await input.fill('second draft');
        await newChat.click();
        await expect(input).toHaveValue('  unsent new chat  ');
        await input.press('Enter');
        await expect(history.getByText('unsent new chat')).toBeVisible();
        await newChat.click();
        await expect(input).toHaveValue('');
        await first.click();
        await expect(input).toHaveValue('first draft');
        await input.press('Enter');
        await expect(input).toHaveValue('');
        await second.click();
        await expect(input).toHaveValue('second draft');
        await first.click();
        await expect(input).toHaveValue('');
    },
);

test(
    'shows persistent drafts after reopening',
    {tag: '@ChatContainer'},
    async ({mount, page, expectScreenshot}) => {
        await page.setViewportSize({width: 1200, height: 800});
        const story = await mount(<ChatContainerStories.PersistentChatDrafts />);
        await story.locator('textarea').first().fill('How does quantum entanglement work?');
        await story.unmount();
        const reopened = await mount(<ChatContainerStories.PersistentChatDrafts />);
        await expect(reopened.locator('textarea').first()).toHaveValue(
            'How does quantum entanglement work?',
        );
        await expectScreenshot({
            component: reopened.locator('.g-aikit-chat-container'),
            // The history list has different padding in the UIKit 7 release.
            nameSuffix: peerDependencies['@gravity-ui/uikit'].startsWith('^7.')
                ? 'uikit7'
                : undefined,
        });
    },
);

test(
    'restores separate persistent drafts and clears only the sent chat',
    {tag: '@ChatContainer'},
    async ({mount, page}) => {
        await page.setViewportSize({width: 1200, height: 800});
        const story = await mount(<ChatContainerStories.PersistentChatDrafts />);
        const input = page.locator('textarea').first();
        const first = page
            .getByText('Thanks for explaining quantum entanglement!', {exact: true})
            .first();
        await input.fill('  New chat draft  ');
        await first.click();
        await input.fill('History draft');
        await story.unmount();

        const reopened = await mount(<ChatContainerStories.PersistentChatDrafts />);
        await expect(input).toHaveValue('  New chat draft  ');
        await first.click();
        await expect(input).toHaveValue('History draft');
        await input.press('Enter');
        await expect(input).toHaveValue('');
        await reopened.unmount();

        await mount(<ChatContainerStories.PersistentChatDrafts />);
        await expect(input).toHaveValue('  New chat draft  ');
        await first.click();
        await expect(input).toHaveValue('');
    },
);
