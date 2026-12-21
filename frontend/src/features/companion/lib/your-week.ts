import type { DashboardWeekDay } from '../api';
import { translation } from '../../../shared/i18n';
import {
    formatDateObject,
    parsePlainDate,
} from '../../../shared/lib/intl/formatDate';
import { formatDuration } from '../../../shared/lib/intl/formatDuration';

export type WeekComparison = {
    key: 'more' | 'less' | 'same';
    difference: number;
};

const comparisonKeys = {
    more: 'dashboard-your-week-more',
    'more-short': 'dashboard-your-week-more-short',
    less: 'dashboard-your-week-less',
    'less-short': 'dashboard-your-week-less-short',
    same: 'dashboard-your-week-same',
    'same-short': 'dashboard-your-week-same-short',
} as const;

export function comparisonMessageKey(
    key: WeekComparison['key'],
    short: boolean,
): string {
    const id = (short ? `${key}-short` : key) as keyof typeof comparisonKeys;
    return comparisonKeys[id];
}

/** Less than a minute apart reads as the same. Hidden when last week had no reading. */
export function weekComparison(
    totalSeconds: number,
    previousSeconds: number,
): WeekComparison | null {
    if (previousSeconds <= 0) return null;
    const difference = totalSeconds - previousSeconds;
    const key =
        Math.abs(difference) < 60 ? 'same' : difference > 0 ? 'more' : 'less';
    return { key, difference: Math.abs(difference) };
}

export function formatWeekDuration(seconds: number): string {
    if (seconds > 0 && seconds < 60) {
        return formatDuration(seconds, { includeSeconds: true });
    }
    if (seconds <= 0) {
        return `0 ${translation.get('units.s')}`;
    }
    return formatDuration(seconds);
}

export function weekDayName(day: string, today: string): string {
    if (day === today) return translation.get('dashboard-your-week-today');
    const date = parsePlainDate(day);
    if (!date) return day;
    return formatDateObject(date, { weekday: 'short', timeZone: 'UTC' });
}

export function weekDayLabel(day: DashboardWeekDay, today: string): string {
    const date = parsePlainDate(day.day);
    const name =
        day.day === today
            ? translation.get('dashboard-your-week-today')
            : date
              ? formatDateObject(date, { weekday: 'long', timeZone: 'UTC' })
              : day.day;
    if (day.reading_time_sec <= 0) {
        return translation.get('dashboard-your-week-day-none', { day: name });
    }
    const time = formatWeekDuration(day.reading_time_sec);
    const books = day.books ?? [];
    if (books.length === 0) {
        return translation.get('dashboard-your-week-day-time', {
            day: name,
            time,
        });
    }
    return translation.get('dashboard-your-week-day', {
        day: name,
        time,
        titles: formatTitles(books.map((book) => book.title)),
    });
}

function formatTitles(titles: string[]): string {
    try {
        return new Intl.ListFormat(translation.getLanguage() || 'en-US', {
            style: 'long',
            type: 'conjunction',
        }).format(titles);
    } catch {
        return titles.join(', ');
    }
}
