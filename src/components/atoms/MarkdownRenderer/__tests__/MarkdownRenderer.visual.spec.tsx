import {expect, test} from '~playwright/core';

import {MarkdownRenderer} from '../MarkdownRenderer';

import {ExternalRuntime} from './ExternalRuntime';
import {MarkdownRendererStories, WideMessageUpdates} from './helpersPlaywright';

test.describe('MarkdownRenderer', {tag: '@MarkdownRenderer'}, () => {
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

    test('should render basic markdown', async ({mount, expectScreenshot}) => {
        await mount(<MarkdownRendererStories.Playground />);

        await expectScreenshot();
    });

    test('should render with transform options and custom plugin', async ({
        mount,
        expectScreenshot,
    }) => {
        await mount(<MarkdownRendererStories.WithTransformOptions />);

        await expectScreenshot();
    });

    test('should open matching links in new tab when enabled', async ({mount, page}) => {
        await page.evaluate(() =>
            window.history.replaceState(null, '', '/markdown-renderer?utm_source=google'),
        );
        const origin = await page.evaluate(() => window.location.origin);

        await mount(
            <MarkdownRenderer
                content={[
                    '[External](https://gravity-ui.com)',
                    '[Anchor](#local)',
                    `[Same document](${origin}/markdown-renderer?utm_source=google#local)`,
                    `[Different query](${origin}/markdown-renderer?utm_source=yandex#local)`,
                    '[Relative anchor](/markdown-renderer?utm_source=google#local)',
                    '[Relative page](/markdown-renderer?utm_source=google)',
                    '[Relative different query](/markdown-renderer?utm_source=yandex#local)',
                    '[Email](mailto:test@example.com)',
                    '[Phone](tel:+1234567890)',
                ].join(' ')}
                openLinksInNewTab
            />,
        );

        const externalLink = page.getByRole('link', {name: 'External'});
        const anchorLink = page.getByRole('link', {name: 'Anchor', exact: true});
        const sameDocumentLink = page.getByRole('link', {name: 'Same document'});
        const differentQueryLink = page.getByRole('link', {name: 'Different query', exact: true});
        const relativeAnchorLink = page.getByRole('link', {name: 'Relative anchor'});
        const relativePageLink = page.getByRole('link', {name: 'Relative page'});
        const relativeDifferentQueryLink = page.getByRole('link', {
            name: 'Relative different query',
        });
        const emailLink = page.getByRole('link', {name: 'Email'});
        const phoneLink = page.getByRole('link', {name: 'Phone'});

        await expect(externalLink).toHaveAttribute('target', '_blank');
        await expect(externalLink).toHaveAttribute('rel', 'noopener noreferrer');
        await expect(anchorLink).not.toHaveAttribute('target', '_blank');
        await expect(anchorLink).not.toHaveAttribute('rel', 'noopener noreferrer');
        await expect(sameDocumentLink).toHaveAttribute('target', '_blank');
        await expect(sameDocumentLink).toHaveAttribute('rel', 'noopener noreferrer');
        await expect(differentQueryLink).toHaveAttribute('target', '_blank');
        await expect(differentQueryLink).toHaveAttribute('rel', 'noopener noreferrer');
        await expect(relativeAnchorLink).not.toHaveAttribute('target', '_blank');
        await expect(relativeAnchorLink).not.toHaveAttribute('rel', 'noopener noreferrer');
        await expect(relativePageLink).toHaveAttribute('target', '_blank');
        await expect(relativePageLink).toHaveAttribute('rel', 'noopener noreferrer');
        await expect(relativeDifferentQueryLink).toHaveAttribute('target', '_blank');
        await expect(relativeDifferentQueryLink).toHaveAttribute('rel', 'noopener noreferrer');
        await expect(emailLink).toHaveAttribute('target', '_blank');
        await expect(emailLink).toHaveAttribute('rel', 'noopener noreferrer');
        await expect(phoneLink).toHaveAttribute('target', '_blank');
        await expect(phoneLink).toHaveAttribute('rel', 'noopener noreferrer');
    });

    test('should keep default link target behavior', async ({mount, page}) => {
        await mount(<MarkdownRenderer content="[Anchor](#local)" />);

        const link = page.getByRole('link', {name: 'Anchor'});

        await expect(link).not.toHaveAttribute('target', '_blank');
        await expect(link).not.toHaveAttribute('rel', 'noopener noreferrer');
    });

    test('should render markdown table inside BaseMessage without broken layout', async ({
        mount,
        expectScreenshot,
    }) => {
        await mount(<MarkdownRendererStories.WithMarkdownTableInMessage />);

        await expectScreenshot();
    });

    test('should render markdown text and table together in assistant message', async ({
        mount,
        expectScreenshot,
    }) => {
        await mount(<MarkdownRendererStories.WithMarkdownTextAndTableInMessage />);

        await expectScreenshot();
    });

    test('should stretch narrow two-column markdown table to full message width', async ({
        mount,
        expectScreenshot,
    }) => {
        await mount(<MarkdownRendererStories.WithMarkdownTableTwoColumnsInMessage />);

        await expectScreenshot();
    });

    test('should wrap long markdown table cell text', async ({mount, expectScreenshot}) => {
        await mount(<MarkdownRendererStories.WithMarkdownTableLongCellInMessage />);

        await expectScreenshot();
    });

    test('should not leak yfm styles onto standalone @diplodoc/transform content', async ({
        mount,
        page,
    }) => {
        await mount(<MarkdownRendererStories.StyleIsolation />);

        const fontWeight = (selector: string) =>
            page.locator(selector).evaluate((el) => getComputedStyle(el).fontWeight);

        // AIKit's accent override (font-weight: 600) applies inside its own renderer.
        await expect.poll(() => fontWeight('[data-qa="aikit-yfm"] strong')).toBe('600');

        // Standalone `.yfm` content must keep `@diplodoc/transform`'s default (700)
        // and stay untouched by AIKit's `.yfm` overrides.
        await expect.poll(() => fontWeight('[data-qa="standalone-yfm"] strong')).toBe('700');
    });

    test('should render with mdx compoentns', async ({mount, expectScreenshot}) => {
        await mount(<MarkdownRendererStories.WithMdxComponents />);

        await expectScreenshot();
    });
});
