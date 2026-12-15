import {expect, test} from '~playwright/core';

import {PromptInput} from '../PromptInput';

import {PromptInputStories} from './helpersPlaywright';

test.describe('PromptInput', {tag: '@PromptInput'}, () => {
    test('should render simple view', async ({mount, expectScreenshot}) => {
        await mount(<PromptInputStories.Playground />);

        await expectScreenshot();
    });

    test('should render full view', async ({mount, expectScreenshot}) => {
        await mount(<PromptInputStories.FullView />);

        await expectScreenshot();
    });

    test('should render with suggestions', async ({mount, expectScreenshot}) => {
        await mount(<PromptInputStories.WithSuggestions />);

        await expectScreenshot();
    });

    test('should forward suggestion id to onSuggestionClick', async ({mount, page}) => {
        await mount(<PromptInputStories.WithSuggestionIdCallback />);

        await page.getByRole('button', {name: 'Yes'}).click();

        await expect(page.locator('[data-qa="suggestion-click"]')).toHaveText(
            'Yes:approve:confirmed',
        );
    });

    test('should render with suggestions and title', async ({mount, expectScreenshot}) => {
        await mount(<PromptInputStories.WithSuggestionsAndTitle />);

        await expectScreenshot();
    });

    test('should render with context indicator', async ({mount, expectScreenshot}) => {
        await mount(<PromptInputStories.WithContextIndicator />);

        await expectScreenshot();
    });

    test('should render with custom top content', async ({mount, expectScreenshot}) => {
        await mount(<PromptInputStories.WithCustomTopContent />);

        await expectScreenshot();
    });

    test('should render with custom bottom content', async ({mount, expectScreenshot}) => {
        await mount(<PromptInputStories.WithCustomBottomContent />);

        await expectScreenshot();
    });

    test('should expose footer customization', async ({mount, page, expectScreenshot}) => {
        await mount(<PromptInputStories.WithCustomizedFooter />);

        await expect(page.locator('.custom-footer')).toBeVisible();
        await expect(page.locator('.custom-footer-content')).toBeVisible();
        await expect(page.locator('.custom-submit')).toHaveAttribute('data-state', 'enabled');
        await expectScreenshot();
    });

    test('should place caret at the end on the first focus only', async ({mount, page}) => {
        await mount(<PromptInputStories.Playground initialValue="some" />);

        const textarea = page.locator('textarea');
        const bounds = await textarea.boundingBox();
        if (!bounds) {
            throw new Error('Expected the textarea to be visible');
        }

        await textarea.click({position: {x: bounds.width - 2, y: 1}});

        await expect(textarea).toBeFocused();
        await expect(textarea).toHaveJSProperty('selectionStart', 4);
        await expect(textarea).toHaveJSProperty('selectionEnd', 4);

        await textarea.press('Tab');
        await expect(textarea).not.toBeFocused();
        await textarea.click({position: {x: 2, y: bounds.height / 2}});

        await expect(textarea).toHaveJSProperty('selectionStart', 0);
        await expect(textarea).toHaveJSProperty('selectionEnd', 0);
    });

    test('should place caret at the end on autofocus', async ({mount, page}) => {
        await mount(
            <PromptInputStories.Playground initialValue="some" bodyProps={{autoFocus: true}} />,
        );

        const textarea = page.locator('textarea');

        await expect(textarea).toBeFocused();
        await expect(textarea).toHaveJSProperty('selectionStart', 4);
        await expect(textarea).toHaveJSProperty('selectionEnd', 4);
    });

    test('should preserve explicit selection on the first focus', async ({mount, page}) => {
        await mount(<PromptInputStories.Playground initialValue="some" />);

        const textarea = page.locator('textarea');

        await textarea.selectText();
        await page.evaluate(
            () =>
                new Promise<void>((resolve) => {
                    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
                }),
        );

        await expect(textarea).toHaveJSProperty('selectionStart', 0);
        await expect(textarea).toHaveJSProperty('selectionEnd', 4);
    });

    test('should preserve a slow pointer selection on the first focus', async ({mount, page}) => {
        await mount(<PromptInputStories.Playground initialValue="some" />);

        const textarea = page.locator('textarea');
        const bounds = await textarea.boundingBox();
        if (!bounds) {
            throw new Error('Expected the textarea to be visible');
        }

        const pointerY = bounds.y + bounds.height / 2;
        await page.mouse.move(bounds.x + 2, pointerY);
        await page.mouse.down();
        await page.evaluate(
            () =>
                new Promise<void>((resolve) => {
                    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
                }),
        );
        await page.mouse.move(bounds.x + bounds.width - 2, pointerY, {steps: 10});
        await page.mouse.up();

        await expect(textarea).toHaveJSProperty('selectionStart', 0);
        await expect(textarea).toHaveJSProperty('selectionEnd', 4);
    });

    test('should render with top panel', async ({mount, expectScreenshot}) => {
        await mount(<PromptInputStories.WithTopPanel />);

        await expectScreenshot();
    });

    test('should render with bottom panel', async ({mount, expectScreenshot}) => {
        await mount(<PromptInputStories.WithBottomPanel />);

        await expectScreenshot();
    });

    test('should render with both panels', async ({mount, expectScreenshot}) => {
        await mount(<PromptInputStories.WithBothPanels />);

        await expectScreenshot();
    });

    test('should render disabled state', async ({mount, expectScreenshot}) => {
        await mount(<PromptInputStories.Disabled />);

        await expectScreenshot();
    });

    for (const view of ['simple', 'full'] as const) {
        test(`should disable ${view} body textarea through body props`, async ({mount, page}) => {
            await mount(
                <PromptInput
                    view={view}
                    onSend={async () => {}}
                    bodyProps={{disabledInput: true}}
                />,
            );

            await expect(page.getByRole('textbox')).toBeDisabled();
        });

        test(`should disable ${view} submit button through footer props`, async ({mount, page}) => {
            await mount(
                <PromptInput
                    view={view}
                    initialValue="Ready to send"
                    onSend={async () => {}}
                    footerProps={{submitButtonProps: {disabled: true}}}
                />,
            );

            const textbox = page.getByRole('textbox');

            await expect(textbox).toBeEnabled();
            await expect(page.getByRole('button')).toBeDisabled();

            await textbox.press('Enter');
            await expect(textbox).toHaveValue('');
        });
    }
});

test.describe('PromptInput commands', {tag: '@PromptInputCommands'}, () => {
    test('should render commands and context', async ({mount, page, expectScreenshot}) => {
        await mount(<PromptInputStories.CommandsAndContext />);
        await expect(page.getByRole('button', {name: 'Add context', exact: true})).toBeVisible();
        await expectScreenshot();
        await page.getByRole('button', {name: 'Commands', exact: true}).click();
        await expect(page.getByRole('option').first()).toBeVisible();
        await expectScreenshot({component: page, fullPage: true, nameSuffix: 'picker'});
    });
    test('should render simple commands', async ({mount, page, expectScreenshot}) => {
        await mount(<PromptInputStories.CommandsSimple />);
        await expectScreenshot();
        await page.getByRole('button', {name: 'Commands', exact: true}).click();
        await expect(page.getByRole('option', {name: /Explain/})).toBeVisible();
        await expectScreenshot({component: page, fullPage: true, nameSuffix: 'picker'});
    });
});

test.describe('PromptInput inline context', {tag: '@PromptInputCommands'}, () => {
    test('should place context at the caret and restore it after a cancelled send', async ({
        mount,
        page,
        expectScreenshot,
    }) => {
        const story = await mount(<PromptInputStories.InlineContext />);
        const input = story.locator('textarea');
        await input.fill('Compare  with the baseline\nKeep this line unchanged.');
        await input.evaluate((element) => (element as HTMLTextAreaElement).setSelectionRange(8, 8));
        await input.pressSequentially('@ar');
        await expect(page.getByRole('option', {name: 'Architecture overview'})).toBeVisible();
        await input.press('Enter');

        const chip = story.locator('mark').filter({hasText: '@Architecture overview'});
        const value = 'Compare @Architecture overview with the baseline\nKeep this line unchanged.';
        await expect(input).toHaveValue(value);
        await expect(chip).toBeVisible();
        const chipBox = await chip.boundingBox();
        const inputBox = await input.boundingBox();
        if (!chipBox?.width || !inputBox?.width) {
            throw new Error('Expected the inline chip and input to have layout boxes');
        }
        expect(chipBox.x).toBeGreaterThan(inputBox.x);
        expect(chipBox.y).toBeGreaterThanOrEqual(inputBox.y);
        expect(chipBox.y).toBeLessThan(inputBox.y + inputBox.height);
        await expect(page.locator('.g-popup:visible')).toHaveCount(0);
        await expectScreenshot({component: story.locator('.g-aikit-prompt-input')});

        await input.press('Home');
        await input.pressSequentially('Please ');
        await expect(input).toHaveValue(`Please ${value}`);
        await expect(chip).toBeVisible();

        const cancel = story.getByRole('switch', {name: 'Cancel sending'});
        await cancel.press('Space');
        await input.press('Enter');
        const submission = story.locator('[data-qa="inline-context-submission"]');
        await expect(submission).toContainText('doc-101');
        await expect(input).toHaveValue(`Please ${value}`);
        await expect(chip).toBeVisible();
        const payload = JSON.parse((await submission.textContent()) ?? '{}');
        expect(payload).toEqual({
            content: `Please ${value}`,
            selections: [
                {
                    sourceId: 'documents',
                    id: 'architecture',
                    title: 'Architecture overview',
                    data: {documentId: 'doc-101'},
                },
            ],
        });

        await cancel.press('Space');
        await input.press('Enter');
        await expect(input).toHaveValue('');
        await expect(chip).toHaveCount(0);
    });

    test('should align inline highlights after switching input views', async ({mount, page}) => {
        const story = await mount(<PromptInputStories.InlineContext />);
        const input = story.locator('textarea');
        const highlight = story.locator('.g-aikit-prompt-input-body__highlights');
        await input.fill('First line\nSecond line ');
        await input.press('End');
        await input.pressSequentially('@ar');
        await page.getByRole('option', {name: 'Architecture overview'}).click();

        const draft = 'First line\nSecond line @Architecture overview ';
        await expect(input).toHaveValue(draft);
        const switchView = story.getByRole('switch', {name: 'Simple input'});
        for (const checked of [true, false]) {
            await switchView.press('Space');
            if (checked) {
                await expect(switchView).toBeChecked();
            } else {
                await expect(switchView).not.toBeChecked();
            }
            await expect(input).toHaveValue(draft);
            await expect(highlight.locator('mark')).toHaveText('@Architecture overview');
            await expect
                .poll(async () => {
                    const [inputBox, highlightBox] = await Promise.all([
                        input.boundingBox(),
                        highlight.boundingBox(),
                    ]);
                    return Boolean(
                        inputBox?.width &&
                            highlightBox?.width &&
                            Math.abs(inputBox.width - highlightBox.width) <= 2 &&
                            Math.abs(inputBox.y - highlightBox.y) <= 2,
                    );
                })
                .toBe(true);
        }
    });

    test('should keep the picker closed when moving the caret inside an intact chip', async ({
        mount,
        page,
    }) => {
        const story = await mount(<PromptInputStories.InlineContext />);
        const input = story.locator('textarea');
        await input.pressSequentially('@ar');
        await page.getByRole('option', {name: 'Architecture overview'}).click();
        await expect(input).toHaveValue('@Architecture overview ');
        await expect
            .poll(() => input.evaluate((element: HTMLTextAreaElement) => element.selectionStart))
            .toBe('@Architecture overview '.length);
        await input.pressSequentially('old');
        await input.press('Home');
        await input.press('ArrowRight');
        await expect
            .poll(() => input.evaluate((element: HTMLTextAreaElement) => element.selectionStart))
            .toBe(1);
        await expect(page.getByRole('listbox')).toBeHidden();
        await input.press('Enter');
        await expect(story.locator('[data-qa="inline-context-submission"]')).toContainText(
            'doc-101',
        );
    });

    for (const suffix of ['old', 'new']) {
        test(`should clear a chip when replacing the whole draft with a matching label (${suffix})`, async ({
            mount,
            page,
        }) => {
            const story = await mount(<PromptInputStories.InlineContext />);
            const input = story.locator('textarea');
            await input.pressSequentially('@ar');
            await page.getByRole('option', {name: 'Architecture overview'}).click();
            await expect
                .poll(() =>
                    input.evaluate((element: HTMLTextAreaElement) => element.selectionStart),
                )
                .toBe('@Architecture overview '.length);
            await input.pressSequentially('old');
            await input.press('ControlOrMeta+a');
            const content = `@Architecture overview ${suffix}`;
            await page.keyboard.insertText(content);
            await expect(input).toHaveValue(content);
            await expect(story.locator('mark')).toHaveCount(0);
            await input.press('Enter');
            const submission = story.locator('[data-qa="inline-context-submission"]');
            await expect(submission).toBeVisible();
            expect(JSON.parse((await submission.textContent()) ?? '{}')).toEqual({content});
        });
    }

    test('should drop context metadata when its inline label is edited', async ({mount, page}) => {
        const story = await mount(<PromptInputStories.InlineContext view="simple" />);
        const input = story.locator('textarea');
        await input.pressSequentially('Read @re');
        await page.getByRole('option', {name: 'Release checklist'}).click();
        await expect(input).toHaveValue('Read @Release checklist ');
        const chip = story.locator('mark');
        await expect(chip).toHaveText('@Release checklist');
        await expect
            .poll(() =>
                input.evaluate((element) => (element as HTMLTextAreaElement).selectionStart),
            )
            .toBe(24);

        await input.evaluate((element) =>
            (element as HTMLTextAreaElement).setSelectionRange(6, 13),
        );
        await input.press('Backspace');
        await expect(chip).toHaveCount(0);
        await input.press('End');
        await input.press('Escape');
        await input.press('Enter');
        const submission = story.locator('[data-qa="inline-context-submission"]');
        await expect(submission).toContainText('Read @ checklist');
        expect(JSON.parse((await submission.textContent()) ?? '{}')).toEqual({
            content: 'Read @ checklist',
        });
    });
});
