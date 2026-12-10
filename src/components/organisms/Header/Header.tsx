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
import {Button, Icon, Menu, MenuItem, Sheet, Spin, Text, useUniqId} from '@gravity-ui/uikit';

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
    const {t} = i18n.useTranslation();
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
    const menuSheetId = useUniqId();
    const menuButtonRef = useRef<HTMLButtonElement>(null);
    const menuContentRef = useRef<HTMLDivElement>(null);

    const changeMenuSheetOpen = useCallback((open: boolean) => {
        setIsMenuSheetVisible(open);
        if (!open) {
            menuButtonRef.current?.focus({preventScroll: true});
        }
    }, []);

    const focusMenuSheet = useCallback(() => {
        const content = menuContentRef.current;
        if (content) {
            const item = content.querySelector<HTMLButtonElement>('[role="menuitem"]:enabled');
            const target = item ?? content;
            if (content.ownerDocument.activeElement !== target) {
                target.focus({preventScroll: true});
            }
        }
    }, []);

    useEffect(() => {
        const content = menuContentRef.current;
        if (isMenuSheetVisible && content && content.ownerDocument.activeElement === content) {
            focusMenuSheet();
        }
    }, [isMenuSheetVisible, menuItems, focusMenuSheet]);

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
                    activityText = t('activity-generating');
                    if (historyActivity.hasUnread) {
                        activityText = t('activity-generating-unread');
                    }
                } else if (showHistoryUnread) {
                    activityText = t('activity-unread');
                }
            }
            const label = [
                tooltipOverride ?? t(tooltipKey as Parameters<typeof i18n>[0]),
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
            t,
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

    const headerMenu = useMemo(() => {
        if (normalizedMenuItems.length === 0) {
            return null;
        }

        const switcherContent = menuButtonIcon ?? <Icon data={Ellipsis} size={iconSize} />;
        const switcherTooltip = menuButtonTooltip ?? t('action-tooltip-menu');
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
                        onClick={() => changeMenuSheetOpen(true)}
                    >
                        {switcherContent}
                    </ActionButton>
                    <Sheet
                        id={menuSheetId}
                        title={t('menu-sheet-title')}
                        open={isMenuSheetVisible}
                        onOpenChange={changeMenuSheetOpen}
                        onTransitionIn={focusMenuSheet}
                        contentClassName={b('menu-sheet-content', {
                            'without-title': !showSheetTitle,
                        })}
                        qa="header-menu-sheet-container"
                    >
                        <div
                            ref={menuContentRef}
                            tabIndex={-1}
                            onKeyDown={(event) => {
                                // The inline menu is the only tab stop in the modal sheet.
                                if (event.key === 'Tab') {
                                    event.preventDefault();
                                }
                            }}
                        >
                            <Menu
                                inline
                                size="xl"
                                qa="header-menu-sheet"
                                aria-label={t('menu-sheet-title')}
                            >
                                {normalizedMenuItems.map((item) => (
                                    <MenuItem
                                        key={item.id}
                                        className={b('menu-item')}
                                        disabled={item.disabled}
                                        qa={item.qa}
                                        onClick={() => {
                                            changeMenuSheetOpen(false);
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
                                    </MenuItem>
                                ))}
                            </Menu>
                        </div>
                    </Sheet>
                </React.Fragment>
            );
        }

        return (
            <Menu
                aria-label={t('menu-sheet-title')}
                trigger={
                    <ActionButton
                        tooltipTitle={switcherTooltip}
                        aria-label={switcherTooltip}
                        size={actionSize}
                        view="flat"
                        className={b('action-button')}
                        qa={switcherQa}
                    >
                        {switcherContent}
                    </ActionButton>
                }
            >
                {normalizedMenuItems.map((item) => (
                    <MenuItem
                        key={item.id}
                        disabled={item.disabled}
                        qa={item.qa}
                        onClick={item.onClick}
                        icon={item.icon ? <span>{item.icon}</span> : undefined}
                    >
                        {item.label}
                    </MenuItem>
                ))}
            </Menu>
        );
    }, [
        actionSize,
        iconSize,
        isMobile,
        isMenuSheetVisible,
        menuSheetId,
        changeMenuSheetOpen,
        focusMenuSheet,
        normalizedMenuItems,
        menuButtonIcon,
        menuButtonQa,
        menuButtonTooltip,
        showSheetTitle,
        t,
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
