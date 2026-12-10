import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';

import {
    ChevronsCollapseUpRight,
    ChevronsExpandUpRight,
    ClockArrowRotateLeft,
    Ellipsis,
    LayoutSideContentLeft,
    Plus,
    Sparkles,
    Xmark,
} from '@gravity-ui/icons';
import {Button, DropdownMenu, Icon, Menu, Sheet, Spin, Text, useUniqId} from '@gravity-ui/uikit';

import {Action} from 'src/types';

import {getControlIconSize} from '../../../hooks/useMobileControlSize';
import {isActionConfig} from '../../../utils/actionUtils';
import {block} from '../../../utils/cn';
import {ActionButton} from '../../atoms/ActionButton';
import {ButtonGroup} from '../../molecules/ButtonGroup';

import {i18n} from './i18n';
import {
    HeaderAction,
    HeaderActionGroup,
    type HeaderActionOrderItem,
    type HeaderMenuItem,
    type HeaderProps,
} from './types';
import {ActionItem, useHeader} from './useHeader';

import './Header.scss';

const b = block('header');
const enabledMenuItemSelector = '[role="menuitem"]:not([aria-disabled="true"])';
const SHEET_EXIT_FALLBACK_MS = 500;

function focusFirstMenuItem(content: HTMLDivElement) {
    const item = content.querySelector<HTMLElement>(enabledMenuItemSelector);
    (item ?? content).focus({preventScroll: true});
}

// Icons for base actions
const ACTION_ICONS: Record<HeaderAction, typeof Xmark> = {
    [HeaderAction.NewChat]: Plus,
    [HeaderAction.History]: ClockArrowRotateLeft,
    [HeaderAction.Folding]: ChevronsCollapseUpRight, // Default icon, will be switched based on state
    [HeaderAction.Close]: Xmark,
};

// Icons for folding states
const FOLDING_ICONS = {
    collapsed: ChevronsExpandUpRight,
    opened: ChevronsCollapseUpRight,
};

type NormalizedMenuItem = HeaderMenuItem & {qa: string};

function getNormalizedMenuItem(
    item: HeaderMenuItem,
    menuItemQa: HeaderProps['menuItemQa'],
): NormalizedMenuItem {
    return {...item, qa: menuItemQa?.[item.id] ?? `header-menu-item-${item.id}`};
}

/**
 * Header component for displaying chat header with navigation and actions
 *
 * @param props - Component props
 * @returns Header component
 */
export function Header(props: HeaderProps) {
    const {
        title,
        preview,
        icon,
        baseActions,
        additionalActions,
        actionsPlacement,
        actionsOrder,
        actionSize,
        isMobile,
        actionIcons,
        menuItems,
        menuButtonTooltip,
        menuButtonIcon,
        menuButtonQa,
        menuItemQa,
        showSheetTitle,
        titlePosition,
        withIcon,
        showTitle = true,
        className,
        historyButtonRef,
        qa,
        actionQa,
        actionTooltipTexts,
    } = useHeader(props);

    const {historyActivity, historySidebarExpanded} = props;
    const [isMenuSheetVisible, setIsMenuSheetVisible] = useState(false);
    const [isMenuSheetMounted, setIsMenuSheetMounted] = useState(false);
    const menuSheetId = useUniqId();
    const menuButtonRef = useRef<HTMLButtonElement>(null);
    const menuContentRef = useRef<HTMLDivElement | null>(null);
    const lastFocusedMenuItemRef = useRef<HTMLElement | null>(null);

    const closeMenuSheet = useCallback(() => {
        setIsMenuSheetVisible(false);
        menuButtonRef.current?.focus({preventScroll: true});
    }, []);

    const openMenuSheet = useCallback(() => {
        setIsMenuSheetMounted(true);
        setIsMenuSheetVisible(true);
    }, []);

    const handleMenuSheetClose = useCallback(() => {
        setIsMenuSheetMounted(false);
        if (isMenuSheetVisible) {
            closeMenuSheet();
        }
    }, [closeMenuSheet, isMenuSheetVisible]);

    useEffect(() => {
        if (isMenuSheetVisible || !isMenuSheetMounted) {
            return undefined;
        }

        // Early UIKit 7 may miss transitionend when the opening animation is interrupted.
        const timer = setTimeout(() => setIsMenuSheetMounted(false), SHEET_EXIT_FALLBACK_MS);
        return () => clearTimeout(timer);
    }, [isMenuSheetVisible, isMenuSheetMounted]);

    // The ref runs when the Sheet mounts its portal or reopens during its exit.
    const setMenuContent = useCallback(
        (content: HTMLDivElement | null) => {
            menuContentRef.current = content;
            lastFocusedMenuItemRef.current = null;
            if (isMenuSheetVisible && content) {
                focusFirstMenuItem(content);
            }
        },
        [isMenuSheetVisible],
    );

    useEffect(() => {
        const content = menuContentRef.current;
        if (!isMenuSheetVisible || !content) {
            return;
        }

        const {activeElement, body} = content.ownerDocument;
        const lastFocusedItem = lastFocusedMenuItemRef.current;
        // Removing the focused node moves focus to the body without a focus event on the menu.
        const lostFocusedItem =
            lastFocusedItem &&
            (activeElement === lastFocusedItem || activeElement === body) &&
            (!content.contains(lastFocusedItem) ||
                !lastFocusedItem.matches(enabledMenuItemSelector));
        if (activeElement === content || lostFocusedItem) {
            lastFocusedMenuItemRef.current = null;
            focusFirstMenuItem(content);
        }
    }, [isMenuSheetVisible, menuItems]);

    const trackMenuFocus = useCallback((event: React.FocusEvent<HTMLDivElement>) => {
        lastFocusedMenuItemRef.current = event.target.closest<HTMLElement>('[role="menuitem"]');
    }, []);

    const handleMenuKeyDown = useCallback(
        (event: React.KeyboardEvent<HTMLDivElement>) => {
            switch (event.key) {
                case 'Escape':
                    // Early UIKit 7 versions do not dismiss the Sheet on Escape.
                    event.preventDefault();
                    event.stopPropagation();
                    closeMenuSheet();
                    break;
                case 'Tab':
                    // The items act as one tab stop. Arrow keys move between items.
                    event.preventDefault();
                    break;
                case 'ArrowDown':
                case 'ArrowUp': {
                    event.preventDefault();
                    const items = Array.from(
                        event.currentTarget.querySelectorAll<HTMLElement>(enabledMenuItemSelector),
                    );
                    if (items.length === 0) {
                        break;
                    }
                    const index = items.findIndex((item) => item === event.target);
                    const nextIndex =
                        event.key === 'ArrowDown' ? index + 1 : Math.max(index, 0) - 1;
                    items[(nextIndex + items.length) % items.length].focus();
                    break;
                }
                default:
                    break;
            }
        },
        [closeMenuSheet],
    );

    const iconSize = getControlIconSize(actionSize);

    // Determine class for title positioning
    const titlePositionClass = b('title-container', {position: titlePosition});

    const iconElement = icon ? (
        <div className={b('icon')}>{icon}</div>
    ) : (
        <Icon data={Sparkles} size={16} />
    );

    // Render base action
    const renderBaseAction = useCallback(
        (action: ActionItem, ref?: React.RefObject<HTMLElement>) => {
            const actionId = action.id as HeaderAction;
            const isHistory = actionId === HeaderAction.History;
            const sidebarExpanded = isHistory ? historySidebarExpanded : undefined;
            const defaultIcon =
                sidebarExpanded === undefined ? ACTION_ICONS[actionId] : LayoutSideContentLeft;
            const IconComponent =
                actionIcons?.[actionId] ??
                (actionId === HeaderAction.Folding && action.foldingState
                    ? FOLDING_ICONS[action.foldingState]
                    : defaultIcon);

            if (!IconComponent) {
                return null;
            }

            // Get tooltip text
            let tooltipKey = `action-tooltip-${action.id}`;
            let tooltipOverride: string | undefined;
            if (action.id === HeaderAction.Folding && action.foldingState) {
                tooltipKey = `action-tooltip-folding-${action.foldingState}`;
                tooltipOverride = actionTooltipTexts?.[HeaderAction.Folding]?.[action.foldingState];
            } else {
                tooltipOverride =
                    actionTooltipTexts?.[action.id as Exclude<HeaderAction, HeaderAction.Folding>];
            }

            // Determine ref for history button
            const buttonRef = action.id === HeaderAction.History ? ref : undefined;

            if (sidebarExpanded !== undefined) {
                tooltipKey = sidebarExpanded
                    ? 'action-tooltip-hide-history'
                    : 'action-tooltip-show-history';
            }

            const showHistorySpinner =
                sidebarExpanded === undefined && historyActivity?.isGenerating;
            const showHistoryUnread = !historyActivity?.isGenerating && historyActivity?.hasUnread;
            let activityText: string | undefined;
            if (isHistory && historyActivity) {
                if (showHistorySpinner) {
                    activityText = i18n('activity-generating');
                    if (historyActivity.hasUnread) {
                        activityText = i18n('activity-generating-unread');
                    }
                } else if (showHistoryUnread) {
                    activityText = i18n('activity-unread');
                }
            }
            const label = [
                tooltipOverride ?? i18n(tooltipKey as Parameters<typeof i18n>[0]),
                activityText,
            ]
                .filter(Boolean)
                .join('. ');

            return (
                <ActionButton
                    key={action.id}
                    ref={buttonRef as React.Ref<HTMLButtonElement>}
                    tooltipTitle={label}
                    aria-label={label}
                    aria-expanded={sidebarExpanded}
                    size={actionSize}
                    view="flat"
                    disabled={action.disabled}
                    onClick={action.onClick}
                    className={b('action-button')}
                    qa={actionQa?.[action.id as HeaderAction] ?? `header-action-${action.id}`}
                >
                    <Button.Icon>
                        <span className={b('action-icon')}>
                            <Icon data={IconComponent} size={iconSize} />
                            {isHistory && historyActivity && (
                                <span className={b('activity')} aria-hidden>
                                    {showHistorySpinner && (
                                        <Spin size="xs" className={b('activity-spinner')} />
                                    )}
                                    {showHistoryUnread && <span className={b('unread-dot')} />}
                                </span>
                            )}
                        </span>
                    </Button.Icon>
                </ActionButton>
            );
        },
        [
            actionIcons,
            actionQa,
            actionSize,
            actionTooltipTexts,
            historyActivity,
            historySidebarExpanded,
            iconSize,
        ],
    );

    // Render additional action
    const renderAdditionalAction = useCallback(
        (action: Action, index: number) => {
            const id = `additional-${index}`;

            if (!isActionConfig(action)) {
                return <React.Fragment key={id}>{action}</React.Fragment>;
            }

            return (
                <ActionButton
                    key={`${index}`}
                    {...action}
                    view={action.view || 'flat'}
                    size={action.size ?? actionSize}
                >
                    {action.icon || action.label}
                </ActionButton>
            );
        },
        [actionSize],
    );

    const normalizedMenuItems = useMemo(
        () => menuItems.map((item) => getNormalizedMenuItem(item, menuItemQa)),
        [menuItems, menuItemQa],
    );

    const dropdownMenuItems = useMemo(
        () =>
            normalizedMenuItems.map((item) => ({
                text: item.label,
                action: item.onClick,
                disabled: item.disabled,
                qa: item.qa,
                ...(item.icon ? {iconStart: item.icon} : {}),
            })),
        [normalizedMenuItems],
    );

    const headerMenu = useMemo(() => {
        if (normalizedMenuItems.length === 0) {
            return null;
        }

        const switcherContent = menuButtonIcon ?? <Icon data={Ellipsis} size={iconSize} />;
        const switcherTooltip = menuButtonTooltip ?? i18n('action-tooltip-menu');
        const switcherQa = menuButtonQa ?? 'header-menu-button';

        if (isMobile) {
            return (
                <React.Fragment>
                    <ActionButton
                        ref={menuButtonRef}
                        tooltipTitle={switcherTooltip}
                        aria-label={switcherTooltip}
                        aria-haspopup="dialog"
                        aria-expanded={isMenuSheetVisible}
                        size={actionSize}
                        view="flat"
                        className={b('action-button')}
                        qa={switcherQa}
                        onClick={openMenuSheet}
                    >
                        {switcherContent}
                    </ActionButton>
                    {isMenuSheetMounted && (
                        <Sheet
                            id={menuSheetId}
                            title={i18n('menu-sheet-title')}
                            visible={isMenuSheetVisible}
                            onClose={handleMenuSheetClose}
                            contentClassName={b('menu-sheet-content', {
                                'without-title': !showSheetTitle,
                            })}
                            qa="header-menu-sheet-container"
                        >
                            <div
                                ref={setMenuContent}
                                tabIndex={-1}
                                onFocusCapture={trackMenuFocus}
                                onKeyDown={handleMenuKeyDown}
                            >
                                <Menu
                                    size="xl"
                                    qa="header-menu-sheet"
                                    aria-label={i18n('menu-sheet-title')}
                                >
                                    {normalizedMenuItems.map((item) => (
                                        <Menu.Item
                                            key={item.id}
                                            className={b('menu-item')}
                                            disabled={item.disabled}
                                            extraProps={{
                                                'aria-disabled': item.disabled || undefined,
                                            }}
                                            qa={item.qa}
                                            onClick={() => {
                                                closeMenuSheet();
                                                item.onClick();
                                            }}
                                        >
                                            <span className={b('menu-item-content')}>
                                                {item.icon ? (
                                                    <span className={b('menu-item-icon')}>
                                                        {item.icon}
                                                    </span>
                                                ) : null}
                                                {item.label}
                                            </span>
                                        </Menu.Item>
                                    ))}
                                </Menu>
                            </div>
                        </Sheet>
                    )}
                </React.Fragment>
            );
        }

        return (
            <DropdownMenu
                items={dropdownMenuItems}
                renderSwitcher={(switcherProps) => (
                    <ActionButton
                        {...switcherProps}
                        tooltipTitle={switcherTooltip}
                        size={actionSize}
                        view="flat"
                        className={b('action-button')}
                        qa={switcherQa}
                    >
                        {switcherContent}
                    </ActionButton>
                )}
            />
        );
    }, [
        actionSize,
        iconSize,
        isMobile,
        isMenuSheetVisible,
        isMenuSheetMounted,
        menuSheetId,
        closeMenuSheet,
        openMenuSheet,
        handleMenuSheetClose,
        handleMenuKeyDown,
        setMenuContent,
        trackMenuFocus,
        dropdownMenuItems,
        normalizedMenuItems,
        menuButtonIcon,
        menuButtonQa,
        menuButtonTooltip,
        showSheetTitle,
    ]);

    const [leftBaseActions, rightBaseActions] = useMemo(() => {
        const left: ActionItem[] = [];
        const right: ActionItem[] = [];
        baseActions.forEach((action) => {
            (actionsPlacement.base?.[action.id as HeaderAction] === 'left' ? left : right).push(
                action,
            );
        });
        return [left, right];
    }, [actionsPlacement.base, baseActions]);

    const renderActions = (side: 'left' | 'right') => {
        const sideAdditionalActions =
            (actionsPlacement.additional ?? 'right') === side ? additionalActions : [];
        const sideMenu = (actionsPlacement.menu ?? 'right') === side ? headerMenu : null;
        const sideBaseActions = side === 'left' ? leftBaseActions : rightBaseActions;
        if (sideAdditionalActions.length === 0 && !sideMenu && sideBaseActions.length === 0) {
            return null;
        }
        const legacyOrder: HeaderActionOrderItem[] = [
            ...(sideAdditionalActions.length > 0 ? [HeaderActionGroup.Additional] : []),
            ...(sideMenu ? [HeaderActionGroup.Menu] : []),
            ...sideBaseActions.map((action) => action.id as HeaderAction),
        ];
        const requestedOrder = actionsOrder[side] ?? [];
        const available = new Set(legacyOrder);
        const ordered = [...new Set([...requestedOrder, ...legacyOrder])].filter((item) =>
            available.has(item),
        );

        const renderOrderedAction = (item: HeaderActionOrderItem) => {
            if (item === HeaderActionGroup.Additional) {
                return sideAdditionalActions.map((action, index) =>
                    renderAdditionalAction(action, index),
                );
            }
            if (item === HeaderActionGroup.Menu) {
                return <React.Fragment key="menu">{sideMenu}</React.Fragment>;
            }
            const action = sideBaseActions.find((candidate) => candidate.id === item);
            return action ? renderBaseAction(action, historyButtonRef) : null;
        };

        return <ButtonGroup>{ordered.map(renderOrderedAction)}</ButtonGroup>;
    };

    const leftActions = renderActions('left');
    const rightActions = renderActions('right');

    return (
        <div className={b('', className)} data-qa={qa}>
            {(withIcon || leftActions) && (
                <div className={b('left')}>
                    {withIcon && iconElement}
                    {leftActions}
                </div>
            )}

            {/* Center part: title with preview */}
            {showTitle && (
                <div className={titlePositionClass}>
                    {title && (
                        <Text title={title} as="div" variant="subheader-2" className={b('title')}>
                            {title}
                        </Text>
                    )}
                    {preview && <div className={b('preview')}>{preview}</div>}
                </div>
            )}

            {rightActions}
        </div>
    );
}
