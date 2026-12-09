import { fetchJson } from '../../shared/api-fetch';
import type { AllAnnotationsEntry } from '../../shared/contracts';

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
    added: number;
    updated: number;
    removed: number;
    new_highlights: number;
    output: string;
    error: string | null;
}
export interface SyncOverview {
    configured: boolean;
    live: { running: boolean; phase: string; output: string };
    last_success_at: string | null;
    statistics_modified_at: string | null;
    history: SyncRun[];
}
export const companionApi = {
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
};
