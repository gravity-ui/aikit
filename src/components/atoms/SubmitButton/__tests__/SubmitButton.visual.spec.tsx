import {expect, test} from '~playwright/core';

import {SubmitButtonStories} from './helpersPlaywright';

test.describe('SubmitButton', {tag: '@SubmitButton'}, () => {
    test('should render enabled state', async ({mount, expectScreenshot}) => {
        await mount(<SubmitButtonStories.Enabled />);

        await expectScreenshot();
    });

    test('should render disabled state', async ({mount, expectScreenshot}) => {
        await mount(<SubmitButtonStories.Disabled />);

        await expectScreenshot();
    });

    test('should render loading state', async ({mount, expectScreenshot}) => {
        await mount(<SubmitButtonStories.Loading />);

        await expectScreenshot();
    });

    test('should render cancelable state', async ({mount, expectScreenshot}) => {
        await mount(<SubmitButtonStories.Cancelable />);

        await expectScreenshot();
    });

    test('should render all sizes', async ({mount, expectScreenshot}) => {
        await mount(<SubmitButtonStories.Size />);

        await expectScreenshot();
    });

    test('should render all states', async ({mount, expectScreenshot}) => {
        await mount(<SubmitButtonStories.States />);

        await expectScreenshot();
    });

    test('should render cancelable state with text', async ({mount, expectScreenshot}) => {
        await mount(<SubmitButtonStories.CancelableWithText />);

        await expectScreenshot();
    });

    test('should name all submit states before interaction', async ({mount, page}) => {
        await mount(<SubmitButtonStories.States />);
        const buttons = page.getByRole('button');
        await expect(buttons.nth(0)).toHaveAccessibleName('Send');
        await expect(buttons.nth(1)).toHaveAccessibleName('Send');
        await expect(buttons.nth(1)).toBeDisabled();
        await expect(buttons.nth(2)).toHaveAccessibleName('Send');
        await expect(buttons.nth(2)).toBeDisabled();
        await expect(buttons.nth(2)).toHaveAttribute('aria-busy', 'true');
        await expect(buttons.nth(3)).toHaveAccessibleName('Cancel');
    });

    test('should keep visible cancel text as the name when its tooltip opens', async ({
        mount,
        page,
    }) => {
        await mount(<SubmitButtonStories.CancelableWithText />);
        const stop = page.getByRole('button', {name: 'Stop'});
        await stop.hover();
        await expect(page.getByText('Cancel', {exact: true})).toBeVisible();
        await expect(stop).toHaveAccessibleName('Stop');
    });
});
