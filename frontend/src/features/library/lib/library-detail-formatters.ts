import { translation } from '../../../shared/i18n';
import {
    formatInstant,
    formatPlainDate,
    formatPlainDateRange,
    parsePlainDate,
} from '../../../shared/lib/intl/formatDate';
import { formatNumber } from '../../../shared/lib/intl/formatNumber';
import type { LibrarySeries } from '../api/library-data';

function isFiniteNumber(value: unknown): value is number {
    return typeof value === 'number' && Number.isFinite(value);
}

export function normalizeRating(rating: number | null | undefined): number {
    return isFiniteNumber(rating)
        ? Math.max(0, Math.min(5, Math.floor(rating)))
        : 0;
}

export function toProgressPercentage(
    progress: number | null | undefined,
): number {
    if (!isFiniteNumber(progress)) {
        return 0;
    }

    const percent = progress * 100;
    return Math.min(100, Math.max(0, Math.round(percent)));
}

export function formatSeriesDisplay(
    series: LibrarySeries | null | undefined,
): string {
    const normalizedName = (series?.name ?? '').trim();
    if (!normalizedName) {
        return '';
    }

    const normalizedIndex = (series?.index ?? '').trim();
    if (!normalizedIndex) {
        return normalizedName;
    }

    return `${normalizedName} #${normalizedIndex}`;
}

export function formatCompletionDateRange(
    startDate: string,
    endDate: string,
): string {
    return formatPlainDateRange(startDate, endDate, {
        monthStyle: 'short',
        yearDisplay: 'auto',
    });
}

export function formatIsoDate(value: string | null | undefined): string {
    return formatPlainDate(value, {
        monthStyle: 'short',
        yearDisplay: 'auto',
    });
}

export function formatAnnotationDatetime(
    value: string | null | undefined,
): string | null {
    if (!value) {
        return null;
    }

    return formatInstant(value, {
        dateStyle: 'long',
        timeStyle: 'short',
    });
}

// ISO 639-2 tags, including bibliographic forms such as ger, mapped to ISO 639-1.
const ISO639_1: Record<string, string> = {
    alb: 'sq',
    ara: 'ar',
    arm: 'hy',
    baq: 'eu',
    bod: 'bo',
    bul: 'bg',
    bur: 'my',
    cat: 'ca',
    ces: 'cs',
    chi: 'zh',
    cym: 'cy',
    cze: 'cs',
    dan: 'da',
    deu: 'de',
    dut: 'nl',
    ell: 'el',
    eng: 'en',
    est: 'et',
    eus: 'eu',
    fas: 'fa',
    fin: 'fi',
    fra: 'fr',
    fre: 'fr',
    geo: 'ka',
    ger: 'de',
    glg: 'gl',
    gre: 'el',
    heb: 'he',
    hin: 'hi',
    hrv: 'hr',
    hun: 'hu',
    hye: 'hy',
    ice: 'is',
    ind: 'id',
    isl: 'is',
    ita: 'it',
    jpn: 'ja',
    kat: 'ka',
    kor: 'ko',
    lat: 'la',
    lav: 'lv',
    lit: 'lt',
    mac: 'mk',
    mao: 'mi',
    may: 'ms',
    mkd: 'mk',
    mri: 'mi',
    msa: 'ms',
    mya: 'my',
    nld: 'nl',
    nor: 'no',
    per: 'fa',
    pol: 'pl',
    por: 'pt',
    ron: 'ro',
    rum: 'ro',
    rus: 'ru',
    slk: 'sk',
    slo: 'sk',
    slv: 'sl',
    spa: 'es',
    sqi: 'sq',
    srp: 'sr',
    swe: 'sv',
    tha: 'th',
    tib: 'bo',
    tur: 'tr',
    ukr: 'uk',
    vie: 'vi',
    wel: 'cy',
    zho: 'zh',
};

function canonicalLanguage(value: string): string {
    const base = value.trim().replaceAll('_', '-').toLowerCase().split('-')[0];
    return ISO639_1[base] ?? base;
}

export function formatLanguageDisplayName(
    value: string | null | undefined,
): string {
    if (!value || !value.trim()) {
        return '--';
    }

    const language = canonicalLanguage(value);
    if (!language) {
        return value.trim().toUpperCase();
    }

    try {
        const displayNames = new Intl.DisplayNames(
            [translation.getLanguage() || 'en-US'],
            {
                type: 'language',
            },
        );
        return displayNames.of(language) ?? language.toUpperCase();
    } catch {
        return language.toUpperCase();
    }
}

export function formatReadingSpeed(value: number | null | undefined): string {
    if (!isFiniteNumber(value)) {
        return '--';
    }

    return formatNumber(Math.max(0, value), {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
    });
}

/**
 * Estimate the remaining reading time (in seconds) for an in-progress book.
 *
 * Method C (primary) — page coverage: `(total_pages - pages_read) / speed`.
 * `pages_read` is the count of *distinct* pages KOReader has logged as read, so
 * this is robust both to jumping ahead (position ≠ pages actually read) and to
 * partial time tracking. It needs an accurate total page count and reading speed.
 *
 * Method B (fallback) — position based: `total_pages * (1 - position) / speed`.
 * Used when we don't have distinct-pages-read. Assumes everything before the
 * current position is read, so it under-counts when chapters are skipped.
 *
 * Method A (last resort) — time based: `time_spent * (1 - position) / position`.
 * Used only when no page/speed signal exists. Fragile when progress and tracked
 * time come from inconsistent histories.
 *
 * Returns `null` when there is not enough signal, or when progress is too low
 * (estimate would explode) or effectively complete.
 */
export function estimateTimeToFinishSeconds(params: {
    progress: number | null | undefined;
    totalReadingTimeSec: number | null | undefined;
    readingSpeedPagesPerHour?: number | null | undefined;
    totalPages?: number | null | undefined;
    pagesRead?: number | null | undefined;
}): number | null {
    const {
        progress,
        totalReadingTimeSec,
        readingSpeedPagesPerHour,
        totalPages,
        pagesRead,
    } = params;

    if (!isFiniteNumber(progress) || progress <= 0.02 || progress >= 0.99) {
        return null;
    }

    const hasSpeed =
        isFiniteNumber(readingSpeedPagesPerHour) &&
        readingSpeedPagesPerHour > 0;
    const hasTotalPages = isFiniteNumber(totalPages) && totalPages > 0;

    // Method C — page coverage (primary).
    if (hasSpeed && hasTotalPages && isFiniteNumber(pagesRead)) {
        const remainingPages = Math.max(0, totalPages - pagesRead);
        if (remainingPages > 0) {
            return Math.round(
                (remainingPages / readingSpeedPagesPerHour) * 3600,
            );
        }
    }

    // Method B — position based (fallback).
    if (hasSpeed && hasTotalPages) {
        const remainingPages = totalPages * (1 - progress);
        return Math.round((remainingPages / readingSpeedPagesPerHour) * 3600);
    }

    // Method A — time based (last resort).
    if (isFiniteNumber(totalReadingTimeSec) && totalReadingTimeSec > 0) {
        return Math.round((totalReadingTimeSec * (1 - progress)) / progress);
    }

    return null;
}

export function calculateAverageReadingSpeed(
    pagesRead: number,
    readingTimeSeconds: number,
): number | null {
    if (!Number.isFinite(pagesRead) || !Number.isFinite(readingTimeSeconds)) {
        return null;
    }

    if (pagesRead <= 0 || readingTimeSeconds <= 0) {
        return null;
    }

    return pagesRead / (readingTimeSeconds / 3600);
}

export function calculateCalendarLengthDays(
    startDate: string,
    endDate: string,
): number | null {
    const start = parsePlainDate(startDate);
    const end = parsePlainDate(endDate);

    if (!start || !end) {
        return null;
    }

    const millisecondsPerDay = 24 * 60 * 60 * 1000;
    const delta = Math.round(
        Math.abs(end.getTime() - start.getTime()) / millisecondsPerDay,
    );
    return delta + 1;
}

export function sanitizeRichTextHtml(rawHtml: string): string {
    if (!rawHtml.trim()) {
        return '';
    }

    if (typeof window === 'undefined' || typeof DOMParser === 'undefined') {
        return rawHtml;
    }

    const parsed = new DOMParser().parseFromString(rawHtml, 'text/html');
    parsed
        .querySelectorAll('script, style, iframe, object, embed')
        .forEach((node) => {
            node.remove();
        });

    parsed.querySelectorAll('*').forEach((element) => {
        for (const attribute of Array.from(element.attributes)) {
            const attributeName = attribute.name.toLowerCase();
            const attributeValue = attribute.value.trim().toLowerCase();

            if (attributeName.startsWith('on')) {
                element.removeAttribute(attribute.name);
                continue;
            }

            if (
                (attributeName === 'href' || attributeName === 'src') &&
                (attributeValue.startsWith('javascript:') ||
                    attributeValue.startsWith('data:') ||
                    attributeValue.startsWith('vbscript:'))
            ) {
                element.removeAttribute(attribute.name);
            }
        }
    });

    return parsed.body.innerHTML;
}
