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
        <aside className="hidden lg:flex fixed left-0 top-0 bottom-0 w-[var(--sidebar-width)] bg-white/90 dark:bg-dark-950/75 backdrop-blur-xs border-r border-gray-200/50 dark:border-dark-700/50 flex-col z-30">
            <div className="py-4 px-4 border-b border-gray-200/50 dark:border-dark-700/50">
                <div className="flex items-center space-x-3">
                    <BrandLogo className="h-10 w-10 shrink-0 rounded-xl shadow-sm" />
                    <div>
                        <h1 className="text-xl font-semibold tracking-tight text-gray-900 dark:text-white">
                            {siteTitle}
                        </h1>
                        <p className="text-xs font-medium text-gray-500 dark:text-dark-400 mt-0.5">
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
                                    className="mx-2 border-t border-gray-200/60 dark:border-dark-700/60"
                                    aria-hidden="true"
                                />
                            )}
                            <Link
                                id={item.id}
                                to={item.href}
                                className={`sidebar-item-modern group ${active ? 'sidebar-item-modern-active' : ''}`}
                            >
                                <div
                                    className={`w-8 h-8 shrink-0 rounded-lg flex items-center justify-center transition-all duration-200 ease-out border-2 border-transparent ${
                                        active
                                            ? 'bg-linear-to-br from-primary-500 to-primary-600 shadow-lg border-primary-400/50!'
                                            : 'bg-gray-100 dark:bg-dark-700 group-hover:bg-primary-100 dark:group-hover:bg-primary-900/40 group-hover:border-primary-200 dark:group-hover:border-primary-600/50 group-hover:-translate-y-0.5'
                                    }`}
                                >
                                    <ItemIcon
                                        className={`w-4 h-4 transition-colors duration-200 ${
                                            active
                                                ? 'text-white'
                                                : 'text-gray-700 dark:text-dark-200 group-hover:text-primary-600 dark:group-hover:text-primary-300'
                                        }`}
                                        aria-hidden="true"
                                    />
                                </div>
                                <span
                                    className={`transition-colors duration-200 ${
                                        active
                                            ? 'text-gray-900 dark:text-white font-semibold'
                                            : 'text-gray-700 dark:text-dark-200 group-hover:text-primary-600 dark:group-hover:text-primary-300 font-medium'
                                    }`}
                                >
                                    {item.label}
                                </span>
                            </Link>
                        </Fragment>
                    );
                })}
            </nav>

            <div className="mt-auto px-3 py-4 border-t border-gray-200/50 dark:border-dark-700/50 space-y-3">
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
                <div className="bg-gray-100/50 dark:bg-dark-900/50 border border-gray-200/50 dark:border-dark-700/50 rounded-lg p-3">
                    <div className="flex items-center mb-2">
                        <div className="w-6 h-6 bg-linear-to-br from-gray-500 to-gray-600 rounded-lg flex items-center justify-center mr-2">
                            <LuGithub
                                className="w-3 h-3 text-white"
                                aria-hidden="true"
                            />
                        </div>
                        <a
                            href="https://github.com/paviro/KOShelf"
                            target="_blank"
                            rel="noreferrer"
                            className="text-sm text-gray-500 dark:text-dark-400 hover:text-primary-400 transition-colors font-medium"
                        >
                            {translation.get('github')}
                        </a>
                        <span className="text-xs font-medium text-gray-400 dark:text-dark-500 ml-1">
                            &middot; {version ?? '--'}
                        </span>
                    </div>
                    <div className="text-xs font-medium leading-tight text-gray-400 dark:text-dark-500">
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
            className={`block rounded-lg p-3 transition-all duration-200 border ${
                active
                    ? 'bg-primary-50/50 dark:bg-primary-900/20 border-primary-200/50 dark:border-primary-700/50'
                    : 'bg-gray-100/50 dark:bg-dark-900/50 border-gray-200/50 dark:border-dark-700/50 hover:bg-gray-200/50 dark:hover:bg-dark-800/50'
            }`}
            aria-label={label}
        >
            <div className="flex items-center">
                <div
                    className={`w-6 h-6 rounded-lg flex items-center justify-center mr-2 ${
                        active
                            ? 'bg-linear-to-br from-primary-400 to-primary-500'
                            : 'bg-linear-to-br from-gray-500 to-gray-600'
                    }`}
                >
                    <Icon className="w-3 h-3 text-white" aria-hidden="true" />
                </div>
                <span
                    className={`text-sm font-medium ${
                        active
                            ? 'text-primary-700 dark:text-primary-300'
                            : 'text-gray-500 dark:text-dark-400'
                    }`}
                >
                    {label}
                </span>
            </div>
        </Link>
    );
}
