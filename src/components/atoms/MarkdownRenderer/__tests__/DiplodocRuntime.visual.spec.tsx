import {expect, test} from '~playwright/core';

import {MarkdownRenderer} from '../MarkdownRenderer';

import {ExternalRuntime} from './ExternalRuntime';
import {WideMessageUpdates} from './WideMessageUpdates';

test.describe('Diplodoc runtime', {tag: '@MarkdownRenderer'}, () => {
    for (const runtime of ['external', 'builtin']) {
        test(`toggles a term once per click with the ${runtime} runtime`, async ({mount, page}) => {
            const content = '[Term](*example)\n\n[*example]: Definition';
            const view = await mount(
                <div>
                    {runtime === 'external' ? (
                        <ExternalRuntime content={content} />
                    ) : (
                        <>
                            <MarkdownRenderer content={content} />
                            <MarkdownRenderer content="**Second**" />
                        </>
                    )}
                </div>,
            );
            if (runtime === 'builtin') {
                await page.waitForFunction(() => 'patchAfterRender' in window);
            }
            const term = view.getByRole('button', {name: 'Term'});
            const definition = view.locator('.yfm-term_dfn');
            await expect(definition).toHaveText('Definition');
            await expect(definition).not.toHaveClass(/\bopen\b/);
            await term.click();
            await expect(definition).toHaveClass(/\bopen\b/);
            await term.click();
            await expect(definition).not.toHaveClass(/\bopen\b/);
        });
    }

    test('keeps multiline cuts and tabs interactive', async ({mount, page}) => {
        const view = await mount(
            <div>
                <MarkdownRenderer content={'{% cut "Open cut" %}\n\nHidden text\n\n{% endcut %}'} />
                <MarkdownRenderer
                    content={
                        '{% list tabs %}\n\n- One\n\n    Content A\n\n- Two\n\n    Content B\n\n{% endlist %}'
                    }
                />
            </div>,
        );
        await page.waitForFunction(() => 'patchAfterRender' in window);
        await expect(view.getByText('Hidden text')).toBeHidden();
        await view.getByText('Open cut', {exact: true}).click();
        await expect(view.getByText('Hidden text')).toBeVisible();
        await expect(view.getByText('Content A')).toBeVisible();
        await expect(view.getByText('Content B')).toBeHidden();
        await view.getByRole('tab', {name: 'Two'}).click();
        await expect(view.getByText('Content B')).toBeVisible();
        await expect(view.getByText('Content A')).toBeHidden();
    });

    test('expands wide content when the built-in runtime loads after window load', async ({
        mount,
        page,
    }) => {
        await page.waitForLoadState('load');
        const view = await mount(<MarkdownRenderer content="Wide block {wide-content=true}" />);
        await expect(view.locator('[wide-content]')).toHaveText('Wide block');
        await page.waitForFunction(() => 'patchAfterRender' in window);
        const wrapper = view.locator('.wide-element-wrapper');
        await expect(wrapper).toBeVisible();
        await wrapper.hover();
        await wrapper.locator('.wide-content-viewer').click();
        const expanded = page.locator('.wide-container .wide-content [wide-content]');
        await expect(expanded).toBeVisible();
        await expect(expanded).toHaveText('Wide block');
    });

    test('initializes wide content in later messages and streaming updates', async ({
        mount,
        page,
    }) => {
        await page.waitForLoadState('load');
        const view = await mount(<WideMessageUpdates />);
        await page.waitForFunction(() => 'patchAfterRender' in window);
        await view.getByRole('button', {name: 'Add message'}).click();
        const wrapper = view.locator('.wide-element-wrapper');
        await expect(wrapper).toHaveText('New message');
        await view.getByRole('button', {name: 'Update message'}).click();
        await expect(wrapper).toHaveText('Streamed update');
        await wrapper.hover();
        await wrapper.locator('.wide-content-viewer').click();
        await expect(page.locator('.wide-container .wide-content')).toHaveText('Streamed update');
    });
});
