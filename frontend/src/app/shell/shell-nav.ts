import { isServeMode } from '../../shared/api';
import type { IconType } from 'react-icons';
import { IoStatsChartOutline } from 'react-icons/io5';
import {
    HiOutlineBookOpen,
    HiOutlineChatBubbleBottomCenterText,
} from 'react-icons/hi2';
import {
    LuCalendarDays,
    LuHistory,
    LuLibrary,
    LuNotebookPen,
    LuSettings,
    LuRefreshCw,
    LuBrain,
    LuLayoutDashboard,
} from 'react-icons/lu';

import type { SiteData } from '../../shared/contracts';
import { translation } from '../../shared/i18n';
import {
    matchRoute,
    resolveMainRouteId,
    type MainRouteId,
} from '../routes/route-registry';

export type NavItem = {
    id?: string;
    routeId: MainRouteId;
    label: string;
    href: string;
    icon: IconType;
};

const ICONS = {
    books: HiOutlineBookOpen,
    comics: HiOutlineChatBubbleBottomCenterText,
    statistics: IoStatsChartOutline,
    calendar: LuCalendarDays,
    notes: LuNotebookPen,
    collections: LuLibrary,
    recap: LuHistory,
    settings: LuSettings,
} as const;

export function buildNavItems(site: SiteData | undefined): NavItem[] {
    if (!site) return [];

    const items: NavItem[] = [];
    const capabilities = site.capabilities;
    if (isServeMode()) {
        items.push({
            routeId: 'dashboard',
            label: translation.get('dashboard'),
            href: '/dashboard',
            icon: LuLayoutDashboard,
        });
    }

    if (capabilities.has_books) {
        items.push({
            routeId: 'books-list',
            label: translation.get('books'),
            href: '/books',
            icon: ICONS.books,
        });
    }

    if (capabilities.has_comics) {
        items.push({
            routeId: 'comics-list',
            label: translation.get('comics'),
            href: '/comics',
            icon: ICONS.comics,
        });
    }

    if (capabilities.has_books || capabilities.has_comics) {
        items.push({
            routeId: 'notes',
            label: translation.get('all-notes'),
            href: '/notes',
            icon: ICONS.notes,
        });
    }

    if (isServeMode()) {
        items.push({
            routeId: 'review',
            label: translation.get('highlight-review'),
            href: '/review',
            icon: LuBrain,
        });
        items.push({
            routeId: 'sync',
            label: translation.get('sync-overview'),
            href: '/sync',
            icon: LuRefreshCw,
        });
    }

    if (
        capabilities.has_collections ||
        capabilities.has_books ||
        capabilities.has_comics
    ) {
        items.push({
            id: 'nav-collections',
            routeId: 'collections',
            label: translation.get('collections'),
            href: '/collections',
            icon: ICONS.collections,
        });
    }

    if (capabilities.has_reading_data) {
        items.push({
            id: 'nav-statistics',
            routeId: 'statistics',
            label: translation.get('statistics'),
            href: '/statistics',
            icon: ICONS.statistics,
        });

        items.push({
            routeId: 'calendar',
            label: translation.get('calendar'),
            href: '/calendar',
            icon: ICONS.calendar,
        });

        items.push({
            id: 'nav-recap',
            routeId: 'recap',
            label: translation.get('recap'),
            href: '/recap',
            icon: ICONS.recap,
        });
    }

    items.push({
        id: 'nav-settings',
        routeId: 'settings',
        label: translation.get('settings'),
        href: '/settings',
        icon: ICONS.settings,
    });

    return items;
}

export function isActivePath(
    currentPath: string,
    routeId: MainRouteId,
): boolean {
    const currentRoute = matchRoute(currentPath);
    if (!currentRoute.routeId) {
        return false;
    }

    const currentMainRoute = resolveMainRouteId(currentRoute.routeId);
    return currentMainRoute === routeId;
}
