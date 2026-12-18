import {expect, test} from '~playwright/core';

import {MarkdownRenderer} from '../MarkdownRenderer';

import {ExternalRuntime} from './ExternalRuntime';
import {WideMessageUpdates} from './WideMessageUpdates';

test.describe('Diplodoc runtime', {tag: '@MarkdownRenderer'}, () => {
    for (const runtime of ['external', 'builtin']) {
        test(`toggles a term once per click with the ${runtime} runtime`, async ({mount, page}) => {
            const view = await mount(
                <div>
                    {runtime === 'external' ? (
                        <ExternalRuntime />
                    ) : (
                        <>
                            <MarkdownRenderer content="**First**" />
                            <MarkdownRenderer content="**Second**" />
                        </>
                    )}
                    <div className="yfm">
                        <button className="yfm-term_title" id="term" {...{'term-key': 'example'}}>
                            Term
                        </button>
                        <div className="yfm-term_dfn" id="example_element">
                            Definition
                        </div>
                    </div>
                </div>,
            );
            if (runtime === 'builtin') {
                await page.waitForFunction(() => 'patchAfterRender' in window);
            } else {
                await expect(view.locator('strong')).toHaveText('Host runtime');
            }
            const term = view.getByRole('button', {name: 'Term'});
            const definition = view.locator('#example_element');
            await term.click();
            await expect(definition).toHaveClass(/\bopen\b/);
            await term.click();
            await expect(definition).not.toHaveClass(/\bopen\b/);
        });
    }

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
