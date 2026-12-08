import {expect, test} from '~playwright/core';

import {PromptInputBodyStories} from './helpersPlaywright';

test.describe('PromptInputBody', {tag: '@PromptInputBody'}, () => {
    test('should render default state', async ({mount, expectScreenshot}) => {
        await mount(<PromptInputBodyStories.Playground />);

        await expectScreenshot();
    });

    test('should render with value', async ({mount, expectScreenshot}) => {
        await mount(<PromptInputBodyStories.WithValue />);

        await expectScreenshot();
    });

    test('should render multi-line', async ({mount, expectScreenshot}) => {
        await mount(<PromptInputBodyStories.MultiLine />);

        await expectScreenshot();
    });

    test('should render with max length', async ({mount, expectScreenshot}) => {
        await mount(<PromptInputBodyStories.WithMaxLength />);

        await expectScreenshot();
    });

    test('should render with custom content', async ({mount, expectScreenshot}) => {
        await mount(<PromptInputBodyStories.WithCustomContent />);

        await expectScreenshot();
    });

    test('should render disabled state', async ({mount, expectScreenshot}) => {
        await mount(<PromptInputBodyStories.Disabled />);

        await expectScreenshot();
    });

    test('should name an empty or filled field without a placeholder', async ({mount, page}) => {
        await mount(<PromptInputBodyStories.Playground placeholder="" />);
        const field = page.getByRole('textbox', {name: 'Message'});
        await expect(field).toBeVisible();
        await field.fill('Hello');
        await expect(field).toHaveAccessibleName('Message');
    });

    test('should honor an associated label and ARIA naming', async ({mount, page}) => {
        await mount(
            <>
                <label htmlFor="reply">Reply to Alex</label>
                <PromptInputBodyStories.Playground placeholder="" controlProps={{id: 'reply'}} />
                <span id="question">Ask a question</span>
                <PromptInputBodyStories.Playground
                    controlProps={{'aria-label': 'Prompt', 'aria-labelledby': 'question'}}
                />
            </>,
        );
        await expect(page.getByRole('textbox', {name: 'Reply to Alex'})).toBeVisible();
        await expect(page.getByRole('textbox', {name: 'Ask a question'})).toBeVisible();
    });
});
