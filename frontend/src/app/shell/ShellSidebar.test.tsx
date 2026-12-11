import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { afterEach, expect, it, vi } from 'vitest';
import { LuRefreshCw, LuSettings } from 'react-icons/lu';
import { ShellSidebar } from './ShellSidebar';
import type { NavItem } from './shell-nav';

vi.mock('../../shared/i18n', () => ({
    translation: { get: (key: string) => key, getLanguage: () => 'en' },
}));
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
const container = document.createElement('div');
const root = createRoot(container);
afterEach(async () => {
    await act(async () => root.render(null));
});

const items: NavItem[] = [
    {
        routeId: 'books-list',
        label: 'Books',
        href: '/books',
        icon: LuSettings,
    },
    {
        routeId: 'sync',
        label: 'Sync overview',
        href: '/sync',
        icon: LuRefreshCw,
    },
    {
        routeId: 'settings',
        label: 'Settings',
        href: '/settings',
        icon: LuSettings,
    },
];

it('places sync with the smaller footer links', async () => {
    await act(async () =>
        root.render(
            <MemoryRouter>
                <ShellSidebar
                    navItems={items}
                    currentPath="/books"
                    siteTitle="KoShelf"
                />
            </MemoryRouter>,
        ),
    );

    const sync = container.querySelector('a[href="/sync"]');
    const settings = container.querySelector('a[href="/settings"]');
    const books = container.querySelector('a[href="/books"]');
    const github = container.querySelector(
        'a[href="https://github.com/paviro/KOShelf"]',
    );
    expect(sync).toBeInstanceOf(HTMLAnchorElement);
    expect(settings).toBeInstanceOf(HTMLAnchorElement);
    expect(books).toBeInstanceOf(HTMLAnchorElement);
    expect(github).toBeInstanceOf(HTMLAnchorElement);
    if (
        !(sync instanceof HTMLAnchorElement) ||
        !(settings instanceof HTMLAnchorElement) ||
        !(books instanceof HTMLAnchorElement) ||
        !(github instanceof HTMLAnchorElement)
    ) {
        return;
    }
    expect(sync.className).not.toContain('sidebar-item-modern');
    expect(settings.className).not.toContain('sidebar-item-modern');
    expect(books.className).toContain('sidebar-item-modern');
    expect(
        sync.compareDocumentPosition(settings) &
            Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
        settings.compareDocumentPosition(github) &
            Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
});

it('keeps the statistics divider in the nav list', async () => {
    const navItems: NavItem[] = [
        {
            routeId: 'collections',
            label: 'Collections',
            href: '/collections',
            icon: LuSettings,
        },
        {
            routeId: 'statistics',
            label: 'Statistics',
            href: '/statistics',
            icon: LuSettings,
        },
        {
            routeId: 'calendar',
            label: 'Calendar',
            href: '/calendar',
            icon: LuSettings,
        },
    ];
    await act(async () =>
        root.render(
            <MemoryRouter>
                <ShellSidebar
                    navItems={navItems}
                    currentPath="/collections"
                    siteTitle="KoShelf"
                />
            </MemoryRouter>,
        ),
    );

    const collections = container.querySelector('a[href="/collections"]');
    const statistics = container.querySelector('a[href="/statistics"]');
    const divider = container.querySelector('nav .border-t');
    expect(collections).toBeInstanceOf(HTMLAnchorElement);
    expect(statistics).toBeInstanceOf(HTMLAnchorElement);
    expect(divider).toBeInstanceOf(HTMLElement);
    if (
        !(collections instanceof HTMLAnchorElement) ||
        !(statistics instanceof HTMLAnchorElement) ||
        !(divider instanceof HTMLElement)
    ) {
        return;
    }
    expect(divider.parentElement?.className).toContain('space-y-3');
    expect(divider.parentElement?.className).not.toContain('items-center');
    expect(
        collections.compareDocumentPosition(divider) &
            Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
        divider.compareDocumentPosition(statistics) &
            Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
});
