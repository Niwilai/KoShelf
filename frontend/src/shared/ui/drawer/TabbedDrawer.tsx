import {
    useId,
    type ComponentType,
    type MouseEvent,
    type ReactNode,
} from 'react';

import { useOverlayAnimation } from '../../lib/dom/useOverlayAnimation';
import { CloseButton } from '../button/CloseButton';

export type TabbedDrawerTab<TTabId extends string> = {
    id: TTabId;
    label: string;
    icon?: ComponentType<{ className?: string }>;
    content: ReactNode;
};

type TabbedDrawerProps<TTabId extends string> = {
    open: boolean;
    onClose: () => void;
    ariaLabel: string;
    tabs: readonly TabbedDrawerTab<TTabId>[];
    activeTab: TTabId;
    onTabChange: (tabId: TTabId) => void;
    tabListAriaLabel?: string;
    panelClassName?: string;
};

export function TabbedDrawer<TTabId extends string>({
    open,
    onClose,
    ariaLabel,
    tabs,
    activeTab,
    onTabChange,
    tabListAriaLabel,
    panelClassName,
}: TabbedDrawerProps<TTabId>) {
    const { isMounted, isVisible, backdropRef } = useOverlayAnimation(
        open,
        onClose,
    );
    const idBase = useId();

    if (!isMounted) {
        return null;
    }

    const activeTabIndex = tabs.findIndex((tab) => tab.id === activeTab);
    const resolvedActiveTabIndex =
        activeTabIndex >= 0 ? activeTabIndex : tabs.length > 0 ? 0 : -1;
    const resolvedActiveTab =
        resolvedActiveTabIndex >= 0 ? tabs[resolvedActiveTabIndex] : null;

    const handleBackdropMouseDown = (event: MouseEvent<HTMLDivElement>) => {
        if (event.target === event.currentTarget) {
            onClose();
        }
    };

    return (
        <div
            ref={backdropRef}
            className={`fixed inset-0 z-50 p-2 bg-gray-950/45 dark:bg-black/55 backdrop-blur-[2px] transition-opacity duration-300 ${
                isVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
            onMouseDown={handleBackdropMouseDown}
        >
            <div
                className={`ml-auto h-full w-[32rem] max-w-full bg-popover/95 text-popover-foreground backdrop-blur-xl border border-border rounded-2xl overflow-hidden shadow-2xl transform transition-transform duration-300 ${
                    panelClassName ?? ''
                } ${isVisible ? 'translate-x-0' : 'translate-x-full'}`}
                onMouseDown={(event) => event.stopPropagation()}
            >
                <div
                    className="flex flex-col h-full min-h-0"
                    role="dialog"
                    aria-modal="true"
                    aria-label={ariaLabel}
                >
                    <div className="shrink-0 px-4 pt-4 pb-3 border-b border-border bg-background/80 backdrop-blur-xs">
                        <div className="flex items-center justify-between gap-3">
                            <div
                                role="tablist"
                                aria-label={tabListAriaLabel ?? ariaLabel}
                                className="inline-flex items-center gap-1 p-1 rounded-xl bg-muted/70 border border-border shadow-xs"
                            >
                                {tabs.map((tab, index) => {
                                    const isActive =
                                        index === resolvedActiveTabIndex;
                                    const tabId = `${idBase}-tab-${index}`;
                                    const panelId = `${idBase}-panel-${index}`;

                                    return (
                                        <TabButton
                                            key={tab.id}
                                            id={tabId}
                                            panelId={panelId}
                                            active={isActive}
                                            onClick={() => onTabChange(tab.id)}
                                            label={tab.label}
                                            icon={tab.icon}
                                        />
                                    );
                                })}
                            </div>
                            <CloseButton bordered onClick={onClose} />
                        </div>
                    </div>

                    <div className="flex-1 min-h-0 px-4 py-3">
                        {resolvedActiveTab && (
                            <div
                                id={`${idBase}-panel-${resolvedActiveTabIndex}`}
                                role="tabpanel"
                                aria-labelledby={`${idBase}-tab-${resolvedActiveTabIndex}`}
                                className="h-full overflow-y-auto pr-1"
                                data-tabbed-drawer-scroll-container
                            >
                                {resolvedActiveTab.content}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

type TabButtonProps = {
    id: string;
    panelId: string;
    active: boolean;
    onClick: () => void;
    label: string;
    icon?: ComponentType<{ className?: string }>;
};

function TabButton({
    id,
    panelId,
    active,
    onClick,
    label,
    icon: Icon,
}: TabButtonProps) {
    return (
        <button
            id={id}
            type="button"
            role="tab"
            aria-selected={active}
            aria-controls={panelId}
            aria-label={label}
            tabIndex={active ? 0 : -1}
            onClick={onClick}
            className={`cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-1.5 text-sm font-medium rounded-lg border transition-colors duration-150 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary-500/50 ${
                active
                    ? 'text-foreground bg-background/70 border-border shadow-xs'
                    : 'text-muted-foreground bg-transparent border-transparent hover:text-foreground hover:bg-muted'
            }`}
        >
            {Icon && <Icon className="w-4 h-4" aria-hidden />}
            <span className={Icon ? 'hidden sm:inline' : ''}>{label}</span>
        </button>
    );
}
