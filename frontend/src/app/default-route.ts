import type { SiteData } from '../shared/contracts';

export type DefaultRoute =
    '/dashboard' | '/sync' | '/books' | '/comics' | '/statistics';

export function resolveDefaultRoute(
    site: SiteData | undefined,
    serveMode: boolean,
): DefaultRoute {
    if (serveMode) {
        return site?.capabilities.sync_on_start ? '/sync' : '/dashboard';
    }
    if (site?.capabilities.has_books) {
        return '/books';
    }
    if (site?.capabilities.has_comics) {
        return '/comics';
    }
    return '/statistics';
}
