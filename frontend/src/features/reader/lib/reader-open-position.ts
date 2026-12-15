import type { FoliateView } from '../model/reader-model';
import { resolveCfiFromOpenPosition } from './reader-cfi-resolution';
import { parseKoReaderOpenPosition } from './reader-position-parser';

/** Ignore a barely-started book so it still opens at the beginning. */
const MIN_OPEN_FRACTION = 0.01;
/** `goToFraction(1)` walks off the end of the book. */
const MAX_OPEN_FRACTION = 0.999;

export type ReaderStart =
    | { type: 'annotation' }
    | { type: 'xpointer'; xpointer: string }
    | { type: 'fraction'; fraction: number }
    | { type: 'saved'; cfi: string }
    | { type: 'start' };

export type ReaderOpenInput = {
    hasAnnotationTarget: boolean;
    lastXpointer?: string | null;
    savedCfi?: string | null;
    /** KOReader `percent_finished`, stored as a 0–1 fraction. */
    progress?: number | null;
};

function progressFraction(progress: number | null | undefined): number | null {
    if (
        typeof progress !== 'number' ||
        !Number.isFinite(progress) ||
        progress <= MIN_OPEN_FRACTION
    ) {
        return null;
    }

    return Math.min(progress, MAX_OPEN_FRACTION);
}

/**
 * Where to open the book.
 *
 * A highlight or bookmark link wins. Otherwise the sidecar xpointer wins when
 * it can be mapped, then the saved progress, then a position from this tab.
 * The sidecar stays the Kindle position; this tab's saved place is only used
 * when the sidecar has nothing to open.
 */
export function readerOpenPlan(input: ReaderOpenInput): ReaderStart[] {
    if (input.hasAnnotationTarget) {
        return [{ type: 'annotation' }];
    }

    const plan: ReaderStart[] = [];
    const xpointer = input.lastXpointer?.trim() ?? '';
    if (xpointer && parseKoReaderOpenPosition(xpointer)) {
        plan.push({ type: 'xpointer', xpointer });
    }

    const fraction = progressFraction(input.progress);
    if (fraction !== null) {
        plan.push({ type: 'fraction', fraction });
    }

    const savedCfi = input.savedCfi?.trim() ?? '';
    if (savedCfi) {
        plan.push({ type: 'saved', cfi: savedCfi });
    }

    plan.push({ type: 'start' });
    return plan;
}

async function applyReaderStart(
    view: FoliateView,
    step: ReaderStart,
): Promise<boolean> {
    if (step.type === 'annotation' || step.type === 'start') {
        await view.init({ showTextStart: true });
        return true;
    }

    if (step.type === 'saved') {
        await view.init({ lastLocation: step.cfi });
        return true;
    }

    if (step.type === 'fraction') {
        await view.init({ showTextStart: true });
        await view.goToFraction(step.fraction);
        return true;
    }

    const cfi = await resolveCfiFromOpenPosition(view, step.xpointer);
    if (!cfi) {
        return false;
    }

    await view.init({ lastLocation: cfi });
    return true;
}

/** Open at the first position in the plan that the book can show. */
export async function openReaderAtSavedPosition(
    view: FoliateView,
    input: ReaderOpenInput,
): Promise<ReaderStart | null> {
    const plan = readerOpenPlan(input);
    let lastError: unknown;
    for (const step of plan) {
        try {
            if (await applyReaderStart(view, step)) {
                return step;
            }
        } catch (error) {
            lastError = error;
        }
    }

    if (lastError) {
        throw lastError;
    }

    return null;
}
