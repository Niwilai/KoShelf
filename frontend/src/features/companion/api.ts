import { fetchJson } from '../../shared/api-fetch';
import type {
    AllAnnotationsEntry,
    ReadingStreaks,
} from '../../shared/contracts';

export type ReviewAction = 'again' | 'remembered' | 'hide' | 'restore';
export interface ReviewQueue {
    items: AllAnnotationsEntry[];
    reviewed_today: number;
    daily_goal: number;
    hidden_count: number;
    total_due: number;
}
export interface SyncRun {
    id: number;
    started_at: string;
    finished_at: string | null;
    status: 'running' | 'succeeded' | 'failed';
    direction?: 'pull' | 'send' | 'bookorbit';
    added: number;
    updated: number;
    removed: number;
    new_highlights: number;
    output: string;
    error: string | null;
}
export interface BookOrbitBook {
    id: string;
    title: string;
    authors: string[];
}
export interface SyncOverview {
    configured: boolean;
    send_configured: boolean;
    bookorbit_configured: boolean;
    bookorbit_books: BookOrbitBook[];
    pending_sends: number;
    live: { running: boolean; phase: string; output: string };
    last_success_at: string | null;
    statistics_modified_at: string | null;
    history: SyncRun[];
}
export interface DashboardWeekBook {
    id: string;
    title: string;
    cover_url: string;
    content_type: 'book' | 'comic';
}
export interface DashboardWeekDay {
    day: string;
    reading_time_sec: number;
    books?: DashboardWeekBook[];
}
export interface DashboardTimeToReadBook {
    id: string;
    title: string;
    cover_url: string;
    content_type: 'book' | 'comic';
    progress: number;
    seconds_left: number;
}
export interface DashboardData {
    day: string;
    has_reading_data: boolean;
    streaks: ReadingStreaks;
    week: DashboardWeekDay[];
    previous_week_reading_time_sec?: number;
    time_to_read?: DashboardTimeToReadBook[];
    quote: AllAnnotationsEntry | null;
}
export type InsightsRange = '30' | '90' | '365' | 'all';
export type TasteDimension = 'authors' | 'genres' | 'languages' | 'series';
export interface TasteBucket {
    label: string | null;
    reading_time_sec: number;
}
export interface ReadingInsightsData {
    from_day: string | null;
    to_day: string;
    timezone: string;
    day_start: string;
    total_reading_time_sec: number;
    books_read: number;
    hours: number[][];
    authors: TasteBucket[];
    genres: TasteBucket[];
    languages: TasteBucket[];
    series: TasteBucket[];
}
export interface ReadingGoalData {
    target: number | null;
}
export interface GoodreadsRatingData {
    book_id?: string | null;
    rating?: number | null;
    rating_count?: number | null;
    url?: string | null;
}
export type RelatedKind = 'finished' | 'progress';
export interface RelatedReason {
    id: string;
    title: string;
    kind: RelatedKind;
}
export interface RelatedBook {
    title: string;
    authors: string[];
    cover_url: string | null;
    url: string;
    asin?: string;
    reasons: RelatedReason[];
}
export interface RelatedBooksData {
    books: RelatedBook[];
    page?: number;
    pages?: number;
}
export const companionApi = {
    insights: (range: InsightsRange) =>
        fetchJson(
            `/api/reading-insights?range=${range}`,
        ) as Promise<ReadingInsightsData>,
    dashboard: () => fetchJson('/api/dashboard') as Promise<DashboardData>,
    relatedBooks: (page?: number) =>
        fetchJson(
            page ? `/api/related-books?page=${page}` : '/api/related-books',
        ) as Promise<RelatedBooksData>,
    refreshRelatedBooks: () =>
        fetchJson('/api/related-books', {
            method: 'POST',
        }) as Promise<RelatedBooksData>,
    readingGoal: () =>
        fetchJson('/api/reading-goal') as Promise<ReadingGoalData>,
    setReadingGoal: (target: number) =>
        fetchJson('/api/reading-goal', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ target }),
        }) as Promise<ReadingGoalData>,
    review: (hidden: boolean) =>
        fetchJson(`/api/review?hidden=${hidden}`) as Promise<ReviewQueue>,
    recordReview: (id: string, action: ReviewAction) =>
        fetchJson(`/api/review/${encodeURIComponent(id)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action }),
        }),
    sync: () => fetchJson('/api/sync') as Promise<SyncOverview>,
    startSync: () => fetchJson('/api/sync', { method: 'POST' }),
    startSend: () => fetchJson('/api/sync/send', { method: 'POST' }),
    startBookOrbit: (itemIds: string[]) =>
        fetchJson('/api/sync/bookorbit', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ item_ids: itemIds }),
        }),
    goodreads: (id: string) =>
        fetchJson(
            `/api/items/${encodeURIComponent(id)}/goodreads`,
        ) as Promise<GoodreadsRatingData>,
};
