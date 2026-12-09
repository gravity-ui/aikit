import {Gear} from '@gravity-ui/icons';

import {expect, test} from '~playwright/core';

import {HeaderAction} from '../types';

import {DynamicMobileMenu, HeaderStories} from './helpersPlaywright';

test.describe('Header', {tag: '@Header'}, () => {
    test('should render with title', async ({mount, expectScreenshot}) => {
        await mount(<HeaderStories.WithTitle />);

        await expectScreenshot();
    });

    test('should truncate long title with ellipsis', async ({mount, expectScreenshot}) => {
        await mount(<HeaderStories.WithLongTitle />);

        await expectScreenshot();
    });

    test('should render with icon', async ({mount, expectScreenshot}) => {
        await mount(<HeaderStories.WithIcon />);

        await expectScreenshot();
    });

    test('should render without icon', async ({mount, expectScreenshot}) => {
        await mount(<HeaderStories.WithoutIcon />);

        await expectScreenshot();
    });

    test('should render with preview', async ({mount, expectScreenshot}) => {
        await mount(<HeaderStories.WithPreview />);

        await expectScreenshot();
    });

    test('should render without title', async ({mount, expectScreenshot}) => {
        await mount(<HeaderStories.WithoutTitle />);

        await expectScreenshot();
    });

    test('should render all title positions', async ({mount, expectScreenshot}) => {
        await mount(<HeaderStories.TitlePositions />);

        await expectScreenshot();
    });

    test('should render all base actions', async ({mount, expectScreenshot}) => {
        await mount(<HeaderStories.BaseActions />);

        await expectScreenshot();
    });

    test('should render a custom folding icon', async ({mount, expectScreenshot}) => {
        await mount(
            <HeaderStories.FoldingInteractive actionIcons={{[HeaderAction.Folding]: Gear}} />,
        );

        await expectScreenshot();
    });

    test('should render with additional actions', async ({mount, expectScreenshot}) => {
        await mount(<HeaderStories.AdditionalActions />);

        await expectScreenshot();
    });

    test('should render full example', async ({mount, expectScreenshot}) => {
        await mount(<HeaderStories.FullExample />);

        await expectScreenshot();
    });

    test('should render with menu items', async ({mount, expectScreenshot}) => {
        await mount(<HeaderStories.WithMenuItems />);

        await expectScreenshot();
    });

    test('should render actions on the left', async ({mount, page}) => {
        await mount(<HeaderStories.ActionsPlacementLeft />);

        const title = page.getByText('Menu and history on the left');
        const history = page.locator('[data-qa="header-action-history"]');
        expect((await history.boundingBox())?.x).toBeLessThan((await title.boundingBox())?.x ?? 0);
    });

    test('should apply custom action order and size', async ({mount, page, expectScreenshot}) => {
        await mount(<HeaderStories.CustomActionsOrderAndSize />);

        const buttons = page.locator('.g-aikit-header button');
        await expect(buttons).toHaveCount(4);
        await expect(buttons.nth(0)).toHaveAttribute('data-qa', 'header-action-history');
        await expect(buttons.nth(1)).toHaveAttribute('data-qa', 'header-menu-button');
        await expect(buttons.nth(3)).toHaveAttribute('data-qa', 'header-action-newChat');
        await expect(buttons.nth(0)).toHaveClass(/g-button_size_l/);
        await expectScreenshot();
    });

    test('should render with menu items open', async ({mount, page, expectScreenshot}) => {
        await mount(<HeaderStories.WithMenuItems />);

        const menuButton = page.locator('[data-qa="header-menu-button"]');
        await menuButton.hover();
        await expect(page.getByText('More actions')).toBeVisible();

        await menuButton.click();
        const menu = page.getByRole('menu');
        await expect(menu).toBeVisible();
        await expect(page.getByText('More actions')).toHaveCount(0);

        await expectScreenshot({component: menu});
    });
});

test.describe('Header mobile', {tag: '@Header'}, () => {
    test.use({viewport: {width: 375, height: 700}});

    test('should open menu in a sheet in mobile mode', async ({mount, page, expectScreenshot}) => {
        await mount(<HeaderStories.MobileMenuItems />);

        await page.locator('[data-qa="header-menu-button"]').click();
        await expect(page.locator('[data-qa="header-menu-sheet-container"]')).toBeVisible();
        await expect(page.locator('[data-qa="header-menu-item-settings"]')).toBeVisible();
        await page.waitForTimeout(500);

        await expectScreenshot({component: page});
    });

    test('should hide the menu sheet title but keep the accessible name', async ({
        mount,
        page,
        expectScreenshot,
    }) => {
        await mount(<HeaderStories.MobileMenuItems showSheetTitle={false} />);

        await page.locator('[data-qa="header-menu-button"]').click();

        const sheet = page.getByRole('dialog', {name: 'More actions'});

        await expect(sheet).toBeVisible();
        await expect(page.getByText('More actions', {exact: true})).toBeHidden();
        await page.waitForTimeout(500);

        await expectScreenshot({component: page});
    });

    test('should focus the mobile menu and restore focus on Escape or selection', async ({
        mount,
        page,
    }) => {
        await mount(
            <HeaderStories.MobileMenuItems
                menuItems={[
                    {id: 'disabled', label: 'Unavailable', disabled: true, onClick: () => {}},
                    {id: 'settings', label: 'Settings', onClick: () => {}},
                    {id: 'export', label: 'Export', onClick: () => {}},
                ]}
            />,
        );
        const trigger = page.getByRole('button', {name: 'More actions'});
        const dialog = page.getByRole('dialog', {name: 'More actions'});
        const settings = dialog.getByRole('menuitem', {name: 'Settings'});
        await expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');
        await expect(trigger).toHaveAttribute('aria-expanded', 'false');
        await trigger.press('Enter');
        await expect(trigger).toHaveAttribute('aria-expanded', 'true');
        await expect(settings).toBeFocused();
        await page.keyboard.press('Tab');
        await expect(settings).toBeFocused();
        await page.keyboard.press('Escape');
        await expect(dialog).toBeHidden();
        await expect(trigger).toHaveAttribute('aria-expanded', 'false');
        await expect(trigger).toBeFocused();

        await trigger.press('Space');
        await expect(settings).toBeFocused();
        await page.keyboard.press('ArrowDown');
        await expect(dialog.getByRole('menuitem', {name: 'Export'})).toBeFocused();
        await page.keyboard.press('Enter');
        await expect(dialog).toBeHidden();
        await expect(trigger).toBeFocused();
    });

    test('should focus newly enabled mobile menu items and keep the selected item', async ({
        mount,
        page,
    }) => {
        await mount(<DynamicMobileMenu />);
        const trigger = page.getByRole('button', {name: 'More actions'});
        await trigger.press('Enter');

        const menu = page.getByRole('menu', {name: 'More actions'});
        const settings = menu.getByRole('menuitem', {name: 'Settings'});
        const exportItem = menu.getByRole('menuitem', {name: 'Export'});
        const share = menu.getByRole('menuitem', {name: 'Share'});
        await expect(menu.locator('..')).toBeFocused();
        await expect(settings).toBeDisabled();
        await expect(exportItem).toBeDisabled();
        await expect(share).toBeDisabled();

        // Simulate an external update without moving focus out of the open sheet.
        const update = page.locator('[data-qa="update-items"]');
        await update.dispatchEvent('click');
        await expect(settings).toBeDisabled();
        await expect(exportItem).toBeFocused();
        await page.keyboard.press('ArrowDown');
        await expect(share).toBeFocused();

        await update.dispatchEvent('click');
        await expect(settings).toBeEnabled();
        await expect(share).toBeFocused();
        await page.keyboard.press('Enter');
        await expect(menu).toBeHidden();
        await expect(trigger).toBeFocused();
        await expect(page.getByRole('status')).toHaveText('Share');
    });

    test('should recover keyboard focus when a mobile menu item is removed', async ({
        mount,
        page,
    }) => {
        await mount(<DynamicMobileMenu />);
        const trigger = page.getByRole('button', {name: 'More actions'});
        await trigger.press('Enter');

        const menu = page.getByRole('menu', {name: 'More actions'});
        const exportItem = menu.getByRole('menuitem', {name: 'Export'});
        const share = menu.getByRole('menuitem', {name: 'Share'});
        await page.locator('[data-qa="update-items"]').dispatchEvent('click');
        await expect(exportItem).toBeFocused();
        await page.locator('[data-qa="remove-export"]').dispatchEvent('click');
        await expect(exportItem).toHaveCount(0);
        await expect(share).toBeFocused();

        await page.locator('[data-qa="remove-share"]').dispatchEvent('click');
        await expect(share).toHaveCount(0);
        await expect(menu.locator('..')).toBeFocused();
        await page.keyboard.press('Escape');
        await expect(trigger).toBeFocused();
    });

    test('should focus the mobile menu when reopened during its exit transition', async ({
        mount,
        page,
    }) => {
        await mount(<HeaderStories.MobileMenuItems />);
        const trigger = page.getByRole('button', {name: 'More actions'});
        const firstItem = page.getByRole('menuitem', {name: 'Settings'});
        await trigger.press('Enter');
        await expect(firstItem).toBeFocused();
        await page.keyboard.press('Escape');
        await expect(trigger).toHaveAttribute('aria-expanded', 'false');
        await trigger.press('Enter');
        await expect(firstItem).toBeFocused();
    });

    test('should close the menu sheet after an item click', async ({mount, page}) => {
        await mount(<HeaderStories.MobileMenuItems />);

        await page.locator('[data-qa="header-menu-button"]').click();
        await expect(page.locator('[data-qa="header-menu-sheet"]')).toBeVisible();

        await page.locator('[data-qa="header-menu-item-settings"]').click();

        await expect(page.locator('[data-qa="header-menu-sheet"]')).toBeHidden();
    });
});
