import {expect, test} from '~playwright/core';

import {MessageListStories} from '../../../organisms/MessageList/__tests__/helpersPlaywright';

import {ChatContentV2Stories} from './helpersPlaywright';

test.describe('ChatContentV2', {tag: '@ChatContentV2'}, () => {
    test('keeps the persistent alert visible with external scrolling', async ({mount}) => {
        const view = await mount(<MessageListStories.WithPersistentAlert scrollMode="external" />);
        const viewport = view.locator('.g-aikit-chat-content-v2__viewport');
        const link = view.getByRole('link', {name: 'About AIKit'});
        // The layout initially follows the bottom of the transcript.
        await expect
            .poll(() => viewport.evaluate((element) => element.scrollTop))
            .toBeGreaterThan(500);
        await expect(link).toBeInViewport();
        await viewport.evaluate((element) => element.scrollTo({top: 500}));
        await expect.poll(() => viewport.evaluate((element) => element.scrollTop)).toBe(500);
        await expect(link).toBeInViewport();
    });

    test('should preserve viewport and focus during history disclosure', async ({mount}) => {
        const component = await mount(<ChatContentV2Stories.Playground />);
        const viewport = component.locator('.g-aikit-chat-content-v2__viewport');
        const disclosure = component.getByRole('button', {name: 'Worked for 3 s'});
        await disclosure.focus();
        const top = await viewport.evaluate((el) => el.scrollTop);
        await disclosure.press('Enter');
        await expect(disclosure).toBeFocused();
        await expect.poll(() => viewport.evaluate((el) => el.scrollTop)).toBe(top);
        await expect(component.getByRole('button', {name: 'Scroll to bottom'})).toBeVisible();
        await component.getByRole('button', {name: 'Scroll to bottom'}).click();
        await expect
            .poll(() =>
                viewport.evaluate((el) =>
                    Math.abs(el.scrollHeight - el.clientHeight - el.scrollTop),
                ),
            )
            .toBeLessThan(2);
    });
});
