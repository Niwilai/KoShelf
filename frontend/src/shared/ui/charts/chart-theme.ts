import { useEffect, useState } from 'react';

import { THEME_PREFERENCE_CHANGE_EVENT } from '../../theme';

export type ChartTheme = {
    foreground: string;
    muted: string;
    card: string;
    border: string;
    dark: boolean;
};

const FALLBACK_THEME: ChartTheme = {
    foreground: '#0f172a',
    muted: '#64748b',
    card: '#ffffff',
    border: '#e2e8f0',
    dark: false,
};

function readToken(
    styles: CSSStyleDeclaration,
    name: string,
    fallback: string,
) {
    const value = styles.getPropertyValue(name).trim();
    return value || fallback;
}

export function readChartTheme(): ChartTheme {
    if (typeof document === 'undefined') {
        return FALLBACK_THEME;
    }

    const styles = getComputedStyle(document.documentElement);
    return {
        foreground: readToken(
            styles,
            '--foreground',
            FALLBACK_THEME.foreground,
        ),
        muted: readToken(styles, '--muted-foreground', FALLBACK_THEME.muted),
        card: readToken(styles, '--card', FALLBACK_THEME.card),
        border: readToken(styles, '--border', FALLBACK_THEME.border),
        dark: document.documentElement.classList.contains('dark'),
    };
}

export function chartTooltip(theme: ChartTheme) {
    return {
        backgroundColor: theme.card,
        borderColor: theme.border,
        textStyle: { color: theme.foreground, fontSize: 12 },
    };
}

export function useChartTheme(): ChartTheme {
    const [theme, setTheme] = useState(readChartTheme);

    useEffect(() => {
        const update = () => setTheme(readChartTheme());
        window.addEventListener(THEME_PREFERENCE_CHANGE_EVENT, update);
        const media =
            typeof window.matchMedia === 'function'
                ? window.matchMedia('(prefers-color-scheme: dark)')
                : null;
        media?.addEventListener('change', update);
        return () => {
            window.removeEventListener(THEME_PREFERENCE_CHANGE_EVENT, update);
            media?.removeEventListener('change', update);
        };
    }, []);

    return theme;
}

export function escapeChartHtml(value: string): string {
    return value
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;');
}
