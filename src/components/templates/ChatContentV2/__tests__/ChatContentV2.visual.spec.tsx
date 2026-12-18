import {expect, test} from '~playwright/core';

import {PersistentAlertToggle} from '../../../organisms/MessageList/__tests__/helpersPlaywright';

import {ChatContentV2Stories} from './helpersPlaywright';

test.describe('ChatContentV2', {tag: '@ChatContentV2'}, () => {
    test('keeps the persistent alert visible with external scrolling', async ({mount}) => {
        const view = await mount(<PersistentAlertToggle external />);
        const viewport = view.locator('.g-aikit-chat-content-v2__viewport');
        const link = view.getByRole('link', {name: 'About AIKit'});
        // The layout initially follows the bottom of the transcript.
        await expect
            .poll(() => viewport.evaluate((element) => element.scrollTop))
            .toBeGreaterThan(500);
        await expect(link).toBeInViewport();
        await viewport.evaluate((element) => element.scrollTo({top: 500}));
        await expect.poll(() => viewport.evaluate((element) => element.scrollTop)).toBe(500);
        await expect(view.getByRole('button', {name: 'Scroll to bottom'})).toBeVisible();
        const message = view.getByText('Message 17', {exact: true});
        await expect(message).toBeInViewport();
        const messageTop = () => message.evaluate((el) => el.getBoundingClientRect().top);
        const initialTop = await messageTop();
        await view.getByRole('button', {name: 'Hide alert'}).click();
        await expect(link).toHaveCount(0);
        await expect.poll(messageTop).toBeCloseTo(initialTop, 0);
        await view.getByRole('button', {name: 'Show alert'}).click();
        await expect.poll(messageTop).toBeCloseTo(initialTop, 0);
        await expect(link).toBeInViewport();
    });

    test('preserves the message near the bottom when hiding a taller alert', async ({mount}) => {
        const view = await mount(<PersistentAlertToggle external />);
        const viewport = view.locator('.g-aikit-chat-content-v2__viewport');
        await viewport.evaluate((el) => el.scrollTo({top: el.scrollHeight - el.clientHeight - 36}));
        await expect(view.getByRole('button', {name: 'Scroll to bottom'})).toBeVisible();
        const message = view.getByText('Message 27', {exact: true});
        await expect(message).toBeInViewport();
        const messageTop = () => message.evaluate((el) => el.getBoundingClientRect().top);
        const initialTop = await messageTop();
        await view.getByRole('button', {name: 'Hide alert'}).click();
        await expect(view.getByRole('link', {name: 'About AIKit'})).toHaveCount(0);
        await expect.poll(messageTop).toBeCloseTo(initialTop, 0);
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
