const {chromium, expect} = require('@playwright/test');

async function check(browser, name, verify) {
    const page = await browser.newPage();
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on('pageerror', (error) => {
        errors.push(error.message);
        console.error(error.message);
    });
    try {
        await page.route('http://consumer.test/', (route) =>
            route.fulfill({contentType: 'text/html', body: '<!doctype html><div id="root"></div>'}),
        );
        await page.goto('http://consumer.test/');
        const base = '.tmp/markdown-smoke/' + name;
        await page.addStyleTag({path: base + '.css'});
        await page.addScriptTag({path: base + '.js'});
        await verify(page);
        expect(errors).toEqual([]);
        console.log('Passed', name);
    } catch (error) {
        console.error(name, await page.locator('body').innerText());
        throw error;
    } finally {
        await page.close();
    }
}

async function main() {
    const browser = await chromium.launch();
    try {
        await check(browser, 'custom', async (page) => {
            await expect(page.locator('output')).toHaveText('**Raw Markdown**');
        });
        await check(browser, 'editor', async (page) => {
            await expect(page.locator('.ProseMirror[contenteditable=true]')).toBeVisible();
            const term = page.getByRole('button', {name: 'Term'});
            const definition = page.locator('.yfm-term_dfn');
            await expect(definition).toHaveText('Definition');
            await expect(definition).not.toHaveClass(/\bopen\b/);
            await term.click();
            await expect(definition).toHaveClass(/\bopen\b/);
            await term.click();
            await expect(definition).not.toHaveClass(/\bopen\b/);
        });
        await check(browser, 'standalone', async (page) => {
            await expect(page.locator('mark')).toHaveText('Rendered MDX');
            await expect(page.locator('svg.flowchart')).toBeVisible();
            await expect(page.getByText('Hidden text')).toBeHidden();
            await page.getByText('Open cut').click();
            await expect(page.getByText('Hidden text')).toBeVisible();
            await expect(page.getByText('Content A')).toBeVisible();
            await expect(page.getByText('Content B')).toBeHidden();
            await page.getByRole('tab', {name: 'Two'}).click();
            await expect(page.getByText('Content B')).toBeVisible();
            await expect(page.getByText('Content A')).toBeHidden();
            await page.locator('.wide-element-wrapper').hover();
            await page.locator('.wide-content-viewer').click();
            await expect(page.locator('.wide-container .wide-content')).toHaveText('Wide block');
        });
    } finally {
        await browser.close();
    }
}
main();
