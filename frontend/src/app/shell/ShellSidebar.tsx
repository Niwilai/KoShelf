import { Fragment } from 'react';
import { Link } from 'react-router';
import type { IconType } from 'react-icons';
import { LuGithub, LuSettings } from 'react-icons/lu';
import { translation } from '../../shared/i18n';
import { formatInstant } from '../../shared/lib/intl/formatDate';
import { isActivePath, type NavItem } from './shell-nav';
import { BrandLogo } from '../../shared/ui/brand/BrandLogo';

type ShellSidebarProps = {
    navItems: NavItem[];
    currentPath: string;
    siteTitle: string;
    generatedAt?: string;
    version?: string;
};

export function ShellSidebar({
    navItems,
    currentPath,
    siteTitle,
    generatedAt,
    version,
}: ShellSidebarProps) {
    const formattedGeneratedAt = formatInstant(generatedAt, {
        dateStyle: 'medium',
        timeStyle: 'short',
    });
    const primaryNavItems = navItems.filter(
        (item) => item.routeId !== 'settings' && item.routeId !== 'sync',
    );
    const syncItem = navItems.find((item) => item.routeId === 'sync');
    const settingsActive = isActivePath(currentPath, 'settings');
    const syncActive = isActivePath(currentPath, 'sync');

    return (
        <aside className="hidden lg:flex fixed left-0 top-0 bottom-0 w-[var(--sidebar-width)] bg-sidebar text-sidebar-foreground border-r border-sidebar-border flex-col z-30">
            <div className="flex items-center py-4 px-4 border-b border-sidebar-border">
                <div className="flex items-center space-x-3">
                    <BrandLogo className="h-10 w-10 shrink-0 rounded-xl shadow-sm" />
                    <div>
                        <h1 className="text-xl font-semibold tracking-tight text-sidebar-foreground">
                            {siteTitle}
                        </h1>
                        <p className="text-xs font-medium text-muted-foreground mt-0.5">
                            {translation.get('reading-companion')}
                        </p>
                    </div>
                </div>
            </div>

            <nav className="flex-1 px-3 py-6 space-y-3">
                {primaryNavItems.map((item, index) => {
                    const active = isActivePath(currentPath, item.routeId);
                    const ItemIcon = item.icon;
                    const showDivider =
                        item.routeId === 'statistics' && index > 0;

                    return (
                        <Fragment key={item.href}>
                            {showDivider && (
                                <div
                                    className="mx-2 border-t border-sidebar-border"
                                    aria-hidden="true"
                                />
                            )}
                            <Link
                                id={item.id}
                                to={item.href}
                                className={`sidebar-item-modern group ${active ? 'sidebar-item-modern-active' : ''}`}
                            >
                                <div
                                    className={`w-8 h-8 shrink-0 rounded-lg flex items-center justify-center transition-colors duration-200 border border-transparent ${
                                        active
                                            ? 'bg-sidebar-primary text-sidebar-primary-foreground'
                                            : 'bg-sidebar-accent text-sidebar-accent-foreground group-hover:border-sidebar-border'
                                    }`}
                                >
                                    <ItemIcon
                                        className={`w-4 h-4 transition-colors duration-200 ${
                                            active
                                                ? 'text-sidebar-primary-foreground'
                                                : 'text-sidebar-foreground'
                                        }`}
                                        aria-hidden="true"
                                    />
                                </div>
                                <span
                                    className={`transition-colors duration-200 ${
                                        active
                                            ? 'text-sidebar-accent-foreground font-semibold'
                                            : 'text-sidebar-foreground font-medium'
                                    }`}
                                >
                                    {item.label}
                                </span>
                            </Link>
                        </Fragment>
                    );
                })}
            </nav>

            <div className="mt-auto px-3 py-4 border-t border-sidebar-border space-y-3">
                {syncItem && (
                    <SidebarFooterLink
                        to={syncItem.href}
                        label={syncItem.label}
                        icon={syncItem.icon}
                        active={syncActive}
                    />
                )}
                <SidebarFooterLink
                    to="/settings"
                    label={translation.get('settings')}
                    icon={LuSettings}
                    active={settingsActive}
                />
                <div className="bg-muted/60 border border-sidebar-border rounded-lg p-3">
                    <div className="flex items-center mb-2">
                        <div className="w-6 h-6 bg-sidebar-accent rounded-lg flex items-center justify-center mr-2">
                            <LuGithub
                                className="w-3 h-3 text-sidebar-accent-foreground"
                                aria-hidden="true"
                            />
                        </div>
                        <a
                            href="https://github.com/paviro/KOShelf"
                            target="_blank"
                            rel="noreferrer"
                            className="text-sm text-muted-foreground hover:text-foreground transition-colors font-medium"
                        >
                            {translation.get('github')}
                        </a>
                        <span className="text-xs font-medium text-muted-foreground ml-1">
                            &middot; {version ?? '--'}
                        </span>
                    </div>
                    <div className="text-xs font-medium leading-tight text-muted-foreground">
                        {translation.get('last-updated')}:{' '}
                        {formattedGeneratedAt}
                    </div>
                </div>
            </div>
        </aside>
    );
}

function SidebarFooterLink({
    to,
    label,
    icon: Icon,
    active,
}: {
    to: string;
    label: string;
    icon: IconType;
    active: boolean;
}) {
    return (
        <Link
            to={to}
            className={`block rounded-lg p-3 transition-colors duration-200 border ${
                active
                    ? 'bg-sidebar-accent text-sidebar-accent-foreground border-sidebar-border'
                    : 'bg-muted/60 border-sidebar-border hover:bg-sidebar-accent'
            }`}
            aria-label={label}
        >
            <div className="flex items-center">
                <div
                    className={`w-6 h-6 rounded-lg flex items-center justify-center mr-2 ${
                        active
                            ? 'bg-sidebar-primary text-sidebar-primary-foreground'
                            : 'bg-sidebar-accent text-sidebar-accent-foreground'
                    }`}
                >
                    <Icon
                        className={`w-3 h-3 ${active ? 'text-sidebar-primary-foreground' : 'text-sidebar-accent-foreground'}`}
                        aria-hidden="true"
                    />
                </div>
                <span
                    className={`text-sm font-medium ${
                        active
                            ? 'text-sidebar-accent-foreground'
                            : 'text-muted-foreground'
                    }`}
                >
                    {label}
                </span>
            </div>
        </Link>
    );
}
