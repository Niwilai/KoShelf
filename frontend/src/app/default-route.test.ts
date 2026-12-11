import { expect, it } from 'vitest';
import type { SiteData } from '../shared/contracts';
import { resolveDefaultRoute } from './default-route';

function site(syncOnStart: boolean): SiteData {
    return {
        title: 'KoShelf',
        language: 'en_US',
        capabilities: {
            has_books: true,
            has_comics: false,
            has_reading_data: true,
            sync_on_start: syncOnStart,
        },
    };
}

it('opens the dashboard in serve mode', () => {
    expect(resolveDefaultRoute(site(false), true)).toBe('/dashboard');
});

it('opens the sync tab when the server was started with --sync', () => {
    expect(resolveDefaultRoute(site(true), true)).toBe('/sync');
});

it('keeps the library home outside serve mode', () => {
    expect(resolveDefaultRoute(site(true), false)).toBe('/books');
});
