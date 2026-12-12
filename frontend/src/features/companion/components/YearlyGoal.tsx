import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { LuTarget } from 'react-icons/lu';
import { api } from '../../../shared/api';
import { translation } from '../../../shared/i18n';
import { StorageManager } from '../../../shared/storage-manager';
import { Button } from '../../../shared/ui/button/Button';
import { companionApi } from '../api';

const GOAL_STORAGE_KEY = 'reading-goal';
const MAX_YEARLY_GOAL = 999;

function parseYearlyGoal(value: string): number | null {
    if (!/^\d{1,3}$/.test(value.trim())) return null;
    const goal = Number(value);
    if (!Number.isInteger(goal) || goal < 1 || goal > MAX_YEARLY_GOAL) {
        return null;
    }
    return goal;
}

function storedYearlyGoal(): number | null {
    const value = StorageManager.getByKey<unknown>(GOAL_STORAGE_KEY);
    return typeof value === 'number' &&
        Number.isInteger(value) &&
        value >= 1 &&
        value <= MAX_YEARLY_GOAL
        ? value
        : null;
}

/** Server value wins. A goal saved by an older build is copied once, then dropped. */
async function loadReadingGoal(): Promise<number | null> {
    const current = await companionApi.readingGoal();
    if (typeof current.target === 'number') {
        StorageManager.removeByKey(GOAL_STORAGE_KEY);
        return current.target;
    }
    const stored = storedYearlyGoal();
    if (stored === null) return null;
    const saved = await companionApi.setReadingGoal(stored);
    StorageManager.removeByKey(GOAL_STORAGE_KEY);
    return saved.target;
}

export function YearlyGoal({ day }: { day: string }) {
    const year = /^(\d{4})-\d{2}-\d{2}$/.exec(day)?.[1] ?? '';
    const queryClient = useQueryClient();
    const goalQuery = useQuery({
        queryKey: ['reading-goal'],
        queryFn: loadReadingGoal,
    });
    const goal = goalQuery.data ?? null;
    const [editing, setEditing] = useState(false);
    const [draft, setDraft] = useState('');
    const save = useMutation({
        mutationFn: (target: number) => companionApi.setReadingGoal(target),
        onSuccess: (saved) => {
            queryClient.setQueryData(['reading-goal'], saved.target);
            setDraft(saved.target === null ? '' : String(saved.target));
            setEditing(false);
        },
    });
    const summary = useQuery({
        queryKey: ['yearly-goal', day],
        queryFn: () => api.getReadingSummary('all', `${year}-01-01`, day),
        enabled: goal !== null && year.length === 4,
        refetchInterval: 60_000,
    });
    const finished = summary.data?.overview.completions;
    const showEditor = goalQuery.isSuccess && (goal === null || editing);
    const reached =
        goal !== null && typeof finished === 'number' && finished >= goal;

    function saveGoal(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const next = parseYearlyGoal(draft);
        if (next === null || save.isPending) return;
        save.mutate(next);
    }

    return (
        <section
            aria-labelledby="dashboard-yearly-goal"
            className="h-full min-w-0 rounded-2xl border border-stone-200/80 dark:border-stone-700/60 bg-white dark:bg-dark-850/50 px-6 py-5 shadow-sm"
        >
            <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-800 dark:text-amber-200">
                        <LuTarget className="w-5 h-5" aria-hidden="true" />
                    </span>
                    <h3
                        id="dashboard-yearly-goal"
                        className="text-sm font-semibold"
                    >
                        {translation.get('dashboard-yearly-goal', { year })}
                    </h3>
                </div>
                {goal !== null && !showEditor && (
                    <button
                        type="button"
                        className="text-sm text-gray-500 dark:text-dark-400 hover:underline"
                        onClick={() => {
                            setDraft(String(goal));
                            setEditing(true);
                        }}
                    >
                        {translation.get('dashboard-yearly-goal-edit')}
                    </button>
                )}
            </div>
            {showEditor ? (
                <form
                    onSubmit={saveGoal}
                    className="mt-4 flex flex-wrap items-end gap-3"
                >
                    <label
                        htmlFor="yearly-goal-count"
                        className="flex min-w-0 flex-1 flex-col gap-2 text-sm text-gray-600 dark:text-dark-300"
                    >
                        {translation.get('dashboard-yearly-goal-prompt', {
                            year,
                        })}
                        <input
                            id="yearly-goal-count"
                            type="number"
                            inputMode="numeric"
                            min={1}
                            max={MAX_YEARLY_GOAL}
                            step={1}
                            required
                            value={draft}
                            autoComplete="off"
                            onChange={(event) => setDraft(event.target.value)}
                            className="w-28 rounded-lg border border-gray-300/70 bg-gray-50 px-3 py-2 text-sm font-medium text-gray-900 focus:outline-hidden focus:ring-2 focus:ring-primary-500/60 dark:border-dark-700 dark:bg-dark-800/70 dark:text-white"
                        />
                    </label>
                    <Button
                        type="submit"
                        variant="neutral"
                        disabled={
                            parseYearlyGoal(draft) === null || save.isPending
                        }
                    >
                        {translation.get('dashboard-yearly-goal-set')}
                    </Button>
                    {goal !== null && (
                        <Button
                            type="button"
                            variant="ghost"
                            onClick={() => setEditing(false)}
                        >
                            {translation.get('cancel')}
                        </Button>
                    )}
                    {save.isError && (
                        <p className="w-full text-sm text-red-700 dark:text-red-300">
                            {translation.get('companion-action-failed')}
                        </p>
                    )}
                </form>
            ) : goalQuery.isPending ? (
                <div
                    className="mt-4 h-9 w-28 animate-pulse rounded-md bg-stone-100 dark:bg-stone-800"
                    aria-hidden="true"
                />
            ) : goalQuery.isError ? (
                <p className="mt-4 text-sm text-red-700 dark:text-red-300">
                    {translation.get('companion-action-failed')}
                </p>
            ) : (
                <div className="mt-4">
                    {summary.isPending ? (
                        <div
                            className="h-9 w-28 animate-pulse rounded-md bg-stone-100 dark:bg-stone-800"
                            aria-hidden="true"
                        />
                    ) : (
                        typeof finished === 'number' &&
                        goal !== null && (
                            <>
                                <p className="text-3xl font-semibold tracking-tight tabular-nums">
                                    {translation.get(
                                        'dashboard-yearly-goal-progress',
                                        { done: finished, goal },
                                    )}
                                </p>
                                <p className="mt-1 text-sm text-gray-500 dark:text-dark-400">
                                    {translation.get('completed-books')}
                                </p>
                                <progress
                                    className="mt-3 h-2 w-full accent-primary-500"
                                    max={goal}
                                    value={Math.min(finished, goal)}
                                    aria-label={translation.get(
                                        'dashboard-yearly-goal',
                                        { year },
                                    )}
                                />
                                {reached && (
                                    <p className="mt-3 text-sm font-medium text-emerald-700 dark:text-emerald-300">
                                        {translation.get(
                                            'dashboard-yearly-goal-reached',
                                        )}
                                    </p>
                                )}
                            </>
                        )
                    )}
                </div>
            )}
        </section>
    );
}
