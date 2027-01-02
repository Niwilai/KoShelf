import type { LibraryListItem } from '../../../shared/contracts';
import { toProgressPercentage } from '../../library/lib/library-detail-formatters';

export const STOP_BANDS = [
    'before-quarter',
    'quarter-half',
    'half-three-quarters',
    'after-three-quarters',
] as const;

export type StopBand = (typeof STOP_BANDS)[number];

export type FunnelStep = {
    key: 'started' | 'quarter' | 'half' | 'three-quarters' | 'finished';
    count: number;
};

export type StopBands = {
    funnel: FunnelStep[];
    stopped: Record<StopBand, LibraryListItem[]>;
    stoppedCount: number;
};

function progressOf(item: LibraryListItem): number {
    return toProgressPercentage(item.progress_percentage);
}

function started(item: LibraryListItem): boolean {
    return (
        item.status === 'reading' ||
        item.status === 'abandoned' ||
        item.status === 'dnf' ||
        item.status === 'complete' ||
        progressOf(item) > 0
    );
}

function finished(item: LibraryListItem): boolean {
    return item.status === 'complete' || progressOf(item) >= 100;
}

function reached(item: LibraryListItem, percent: number): boolean {
    return finished(item) || progressOf(item) >= percent;
}

export function stopBandOf(progress: number): StopBand {
    if (progress < 25) return 'before-quarter';
    if (progress < 50) return 'quarter-half';
    if (progress < 75) return 'half-three-quarters';
    return 'after-three-quarters';
}

export function buildStopBands(items: readonly LibraryListItem[]): StopBands {
    const open = items.filter(started);
    const stopped: Record<StopBand, LibraryListItem[]> = {
        'before-quarter': [],
        'quarter-half': [],
        'half-three-quarters': [],
        'after-three-quarters': [],
    };

    for (const item of items) {
        if (item.status !== 'abandoned' && item.status !== 'dnf') continue;
        stopped[stopBandOf(progressOf(item))].push(item);
    }

    for (const band of STOP_BANDS) {
        stopped[band].sort(
            (left, right) =>
                progressOf(right) - progressOf(left) ||
                left.title.localeCompare(right.title),
        );
    }

    return {
        funnel: [
            { key: 'started', count: open.length },
            {
                key: 'quarter',
                count: open.filter((item) => reached(item, 25)).length,
            },
            {
                key: 'half',
                count: open.filter((item) => reached(item, 50)).length,
            },
            {
                key: 'three-quarters',
                count: open.filter((item) => reached(item, 75)).length,
            },
            { key: 'finished', count: open.filter(finished).length },
        ],
        stopped,
        stoppedCount: STOP_BANDS.reduce(
            (sum, band) => sum + stopped[band].length,
            0,
        ),
    };
}
