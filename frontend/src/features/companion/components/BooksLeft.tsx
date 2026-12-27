import { useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { LuHourglass } from 'react-icons/lu';

import { api } from '../../../shared/api';
import { translation } from '../../../shared/i18n';
import { StorageManager } from '../../../shared/storage-manager';
import { Button } from '../../../shared/ui/button/Button';
import {
    DEFAULT_AGE,
    DEFAULT_UNTIL_AGE,
    MAX_AGE,
    MIN_AGE,
    booksLeft,
    booksLeftGrid,
    parseAge,
    yearWindowStart,
    yearsLeft,
} from '../lib/books-left';

function BooksLeftGrid({ count }: { count: number }) {
    const grid = booksLeftGrid(count);
    if (grid.marks === 0) return null;
    return (
        <div className="mt-4">
            <div
                role="img"
                aria-label={translation.get('dashboard-books-left-count', {
                    count,
                })}
                data-books-left-grid=""
                className="grid w-fit grid-cols-10 gap-1.5"
            >
                {Array.from({ length: grid.marks }, (_, index) => (
                    <span
                        key={index}
                        aria-hidden="true"
                        data-books-left-mark=""
                        className="relative block h-7 w-5 rounded-[2px] bg-emerald-700 dark:bg-emerald-400"
                    >
                        <span className="absolute inset-y-0.5 left-0.5 w-px bg-emerald-950/40" />
                    </span>
                ))}
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
                {grid.each === 1
                    ? translation.get('dashboard-books-left-grid')
                    : translation.get('dashboard-books-left-grid-grouped', {
                          count: grid.each,
                      })}
            </p>
        </div>
    );
}

const AGE_KEY = 'life-age';
const UNTIL_KEY = 'life-until';

function storedAge(key: string, fallback: number): number {
    return parseAge(StorageManager.getByKey(key, fallback)) ?? fallback;
}

export function BooksLeft({ day }: { day: string }) {
    const [age, setAge] = useState(() => storedAge(AGE_KEY, DEFAULT_AGE));
    const [untilAge, setUntilAge] = useState(() =>
        storedAge(UNTIL_KEY, DEFAULT_UNTIL_AGE),
    );
    const [editing, setEditing] = useState(false);
    const [ageDraft, setAgeDraft] = useState(String(age));
    const [untilDraft, setUntilDraft] = useState(String(untilAge));
    const from = yearWindowStart(day);
    const summary = useQuery({
        queryKey: ['books-left', day],
        queryFn: () => api.getReadingSummary('all', from!, day),
        enabled: Boolean(from),
        refetchInterval: 60_000,
    });
    const pace = summary.data?.overview.completions ?? 0;
    const years = yearsLeft(age, untilAge);
    const remaining = booksLeft(pace, years);

    function saveAges(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const nextAge = parseAge(ageDraft);
        const nextUntil = parseAge(untilDraft);
        if (nextAge === null || nextUntil === null || nextUntil <= nextAge) {
            return;
        }
        StorageManager.setByKey(AGE_KEY, nextAge);
        StorageManager.setByKey(UNTIL_KEY, nextUntil);
        setAge(nextAge);
        setUntilAge(nextUntil);
        setEditing(false);
    }

    return (
        <section
            aria-labelledby="dashboard-books-left"
            className="h-full min-w-0 rounded-2xl border border-stone-200/80 bg-card px-6 py-5 shadow-sm dark:border-stone-700/60"
        >
            <div className="flex items-center justify-between gap-4">
                <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-800 dark:text-emerald-200">
                        <LuHourglass className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h3
                        id="dashboard-books-left"
                        className="text-sm font-semibold"
                    >
                        {translation.get('dashboard-books-left')}
                    </h3>
                </div>
                {!editing && (
                    <button
                        type="button"
                        className="text-sm text-muted-foreground hover:underline"
                        onClick={() => {
                            setAgeDraft(String(age));
                            setUntilDraft(String(untilAge));
                            setEditing(true);
                        }}
                    >
                        {translation.get('dashboard-books-left-edit')}
                    </button>
                )}
            </div>
            {editing ? (
                <form
                    onSubmit={saveAges}
                    className="mt-4 flex flex-wrap items-end gap-3"
                >
                    <label
                        htmlFor="books-left-age"
                        className="flex flex-col gap-2 text-sm text-muted-foreground"
                    >
                        {translation.get('dashboard-books-left-age')}
                        <input
                            id="books-left-age"
                            type="number"
                            inputMode="numeric"
                            min={MIN_AGE}
                            max={MAX_AGE}
                            step={1}
                            required
                            value={ageDraft}
                            onChange={(event) =>
                                setAgeDraft(event.target.value)
                            }
                            className="w-24 rounded-lg border border-input bg-background px-3 py-2 text-sm font-medium text-foreground focus:outline-hidden focus:ring-2 focus:ring-ring/50"
                        />
                    </label>
                    <label
                        htmlFor="books-left-until"
                        className="flex flex-col gap-2 text-sm text-muted-foreground"
                    >
                        {translation.get('dashboard-books-left-until')}
                        <input
                            id="books-left-until"
                            type="number"
                            inputMode="numeric"
                            min={MIN_AGE}
                            max={MAX_AGE}
                            step={1}
                            required
                            value={untilDraft}
                            onChange={(event) =>
                                setUntilDraft(event.target.value)
                            }
                            className="w-24 rounded-lg border border-input bg-background px-3 py-2 text-sm font-medium text-foreground focus:outline-hidden focus:ring-2 focus:ring-ring/50"
                        />
                    </label>
                    <Button
                        type="submit"
                        variant="neutral"
                        disabled={
                            parseAge(ageDraft) === null ||
                            parseAge(untilDraft) === null ||
                            (parseAge(untilDraft) ?? 0) <=
                                (parseAge(ageDraft) ?? 0)
                        }
                    >
                        {translation.get('dashboard-books-left-save')}
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setEditing(false)}
                    >
                        {translation.get('cancel')}
                    </Button>
                </form>
            ) : summary.isPending ? (
                <div
                    className="mt-4 h-9 w-28 animate-pulse rounded-md bg-stone-100 dark:bg-stone-800"
                    aria-hidden="true"
                />
            ) : summary.isError ? (
                <p className="mt-4 text-sm text-red-700 dark:text-red-300">
                    {translation.get('companion-action-failed')}
                </p>
            ) : (
                <div className="mt-4">
                    <p className="text-3xl font-semibold tracking-tight tabular-nums">
                        {pace > 0
                            ? translation.get('dashboard-books-left-count', {
                                  count: remaining,
                              })
                            : translation.get('dashboard-books-left-empty')}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                        {translation.get('dashboard-books-left-pace', {
                            count: pace,
                        })}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                        {translation.get('dashboard-books-left-years', {
                            years,
                            age,
                            until: untilAge,
                        })}
                    </p>
                    {pace > 0 && <BooksLeftGrid count={remaining} />}
                    <p className="mt-3 text-sm text-muted-foreground">
                        {translation.get('dashboard-books-left-help')}
                    </p>
                </div>
            )}
        </section>
    );
}
