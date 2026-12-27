import { parsePlainDate } from '../../../shared/lib/intl/formatDate';

export const DEFAULT_AGE = 40;
export const DEFAULT_UNTIL_AGE = 80;
export const MIN_AGE = 1;
export const MAX_AGE = 120;

export function parseAge(value: unknown): number | null {
    const age =
        typeof value === 'number'
            ? value
            : typeof value === 'string' && /^\d{1,3}$/.test(value.trim())
              ? Number(value)
              : NaN;
    if (!Number.isInteger(age) || age < MIN_AGE || age > MAX_AGE) {
        return null;
    }
    return age;
}

export function yearsLeft(age: number, untilAge: number): number {
    return Math.max(0, untilAge - age);
}

/** Inclusive start of the 365-day window that ends on `day`. */
export function yearWindowStart(day: string): string | null {
    const end = parsePlainDate(day);
    if (!end) return null;
    const start = new Date(end.getTime() - 364 * 24 * 60 * 60 * 1000);
    const year = start.getUTCFullYear();
    const month = String(start.getUTCMonth() + 1).padStart(2, '0');
    const date = String(start.getUTCDate()).padStart(2, '0');
    return `${year}-${month}-${date}`;
}

export function booksLeft(pace: number, years: number): number {
    if (!Number.isFinite(pace) || pace <= 0 || years <= 0) {
        return 0;
    }
    return Math.round(pace * years);
}

/** Keep the dashboard grid readable when the remaining count is large. */
export const BOOKS_LEFT_GRID_LIMIT = 120;

export function booksLeftGrid(remaining: number): {
    marks: number;
    each: number;
} {
    if (!Number.isFinite(remaining) || remaining <= 0) {
        return { marks: 0, each: 1 };
    }
    const count = Math.round(remaining);
    if (count <= BOOKS_LEFT_GRID_LIMIT) {
        return { marks: count, each: 1 };
    }
    for (
        let each = Math.ceil(count / BOOKS_LEFT_GRID_LIMIT);
        each <= count;
        each += 1
    ) {
        if (count % each === 0) {
            return { marks: count / each, each };
        }
    }
    return { marks: count, each: 1 };
}
