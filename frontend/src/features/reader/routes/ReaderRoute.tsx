import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useSearchParams } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';

import { useDocumentTitle } from '../../../shared/hooks/useDocumentTitle';
import { useSiteQuery } from '../../../shared/hooks/useSiteQuery';
import { api } from '../../../shared/api';
import { LoadingSpinner } from '../../../shared/ui/feedback/LoadingSpinner';
import { PageErrorState } from '../../../shared/ui/feedback/PageErrorState';
import { translation } from '../../../shared/i18n';
import type {
    LibraryAnnotation,
    LibraryDetailData,
} from '../../library/api/library-data';
import { libraryDetailQueryKey } from '../../library/hooks/useLibraryQueries';
import { useLibraryDetailQuery } from '../../library/hooks/useLibraryQueries';
import { EditWarningModal } from '../../library/components/EditWarningModal';
import { useEditWarning } from '../../library/hooks/useEditWarning';
import { ReaderAnnotationEditor } from '../components/ReaderAnnotationEditor';
import { ReaderHighlightCreate } from '../components/ReaderHighlightCreate';
import { ReaderDrawerPanel } from '../components/ReaderDrawerPanel';
import { ReaderHeader } from '../components/ReaderHeader';
import { ReaderScrubber } from '../components/ReaderScrubber';
import type { ReaderSettingsPanelProps } from '../components/ReaderSettingsPanel';
import { useReaderStyle } from '../hooks/useReaderStyle';
import { useReaderKeyboardNav } from '../hooks/useReaderKeyboardNav';
import { useReaderScrubber } from '../hooks/useReaderScrubber';
import { useReaderThemeObserver } from '../hooks/useReaderThemeObserver';
import { useReaderView } from '../hooks/useReaderView';
import { resolveAnnotationTarget } from '../lib/reader-navigation-resolution';
import {
    captureHighlightPassage,
    captureNewHighlight,
    type HighlightPassage,
} from '../lib/reader-xpointer';
import type {
    FoliateView,
    ReaderLocation,
    ReaderRouteProps,
} from '../model/reader-model';

export function ReaderRoute({ collection }: ReaderRouteProps) {
    const { id } = useParams();
    const [searchParams] = useSearchParams();
    const queryClient = useQueryClient();
    const viewRef = useRef<FoliateView | null>(null);
    const [location, setLocation] = useState<ReaderLocation | null>(null);
    const [drawerOpen, setDrawerOpen] = useState(false);
    const editHighlightId = useRef(searchParams.get('highlight'));
    const [passageMode, setPassageMode] = useState(
        searchParams.get('edit') === 'passage',
    );
    const [pendingPassage, setPendingPassage] =
        useState<HighlightPassage | null>(null);
    const [passageError, setPassageError] = useState<string | null>(null);
    const [pendingCreate, setPendingCreate] = useState<HighlightPassage | null>(
        null,
    );
    const [createNote, setCreateNote] = useState('');
    const [createError, setCreateError] = useState<string | null>(null);
    const [createOpen, setCreateOpen] = useState(false);
    const [saving, setSaving] = useState(false);
    const openedEditRef = useRef(false);

    const detailQuery = useLibraryDetailQuery(collection, id);
    const readerPresentation = detailQuery.data?.reader_presentation;

    const {
        fontSize,
        lineSpacing,
        wordSpacing,
        leftMargin,
        rightMargin,
        topMargin,
        bottomMargin,
        hyphenation,
        floatingPunctuation,
        embeddedFonts,
        effectivePresentation,
        resetToBookDefaults,
        resetToKoShelfDefaults,
        hasBookOverrides,
        hasKoShelfOverrides,
        hasDistinctBookDefaults,
    } = useReaderStyle(id, readerPresentation);
    const scrubber = useReaderScrubber(viewRef);

    const {
        containerRef,
        loading,
        error,
        backHref,
        title,
        chapterLabel,
        chapterHref,
        currentSectionIndex,
        toc,
        highlights,
        bookmarks,
        activeAnnotation,
        dismissAnnotation,
        showAnnotation,
        goTo,
        pulseHighlight,
        handleBackClick,
        handlePrev,
        handleNext,
    } = useReaderView(
        collection,
        viewRef,
        location,
        setLocation,
        scrubber.scrubSettlingRef,
        scrubber.setDragFraction,
        {
            data: detailQuery.data,
            error: detailQuery.error,
            isError: detailQuery.isError,
        },
        fontSize.value,
        lineSpacing.value,
        effectivePresentation,
    );

    const { siteQuery } = useSiteQuery();
    const { guardedAction, warningOpen, acknowledge, cancel } =
        useEditWarning();
    const item = detailQuery.data?.item;
    const canWrite =
        siteQuery.data?.capabilities.has_writeback === true &&
        item?.availability !== 'archived' &&
        item?.has_metadata === true &&
        Boolean(item.metadata_revision);
    useDocumentTitle(title, siteQuery.data?.title);
    useReaderKeyboardNav(handlePrev, handleNext);
    useReaderThemeObserver(
        viewRef,
        fontSize.value,
        lineSpacing.value,
        effectivePresentation,
    );

    const handleTocSelect = useCallback(
        (href: string) => {
            setDrawerOpen(false);
            goTo(href);
        },
        [goTo],
    );

    useEffect(() => {
        if (openedEditRef.current || loading || !passageMode) {
            return;
        }
        const highlightId = editHighlightId.current;
        const annotation = highlights.find((item) => item.id === highlightId);
        if (!annotation) {
            return;
        }
        openedEditRef.current = true;
        showAnnotation(annotation);
        void pulseHighlight(annotation.id);
    }, [
        highlights,
        loading,
        passageMode,
        pulseHighlight,
        showAnnotation,
    ]);

    useEffect(() => {
        if (!passageMode || !activeAnnotation) {
            return;
        }

        const view = viewRef.current;
        if (!view) {
            return;
        }

        const readSelection = () => {
            const contents = view.renderer?.getContents?.() ?? [];
            for (const content of contents) {
                const selection = content.doc.getSelection();
                if (!selection || selection.rangeCount === 0) {
                    continue;
                }
                const range = selection.getRangeAt(0);
                if (range.collapsed) {
                    continue;
                }
                void captureHighlightPassage(
                    view,
                    activeAnnotation,
                    content.doc,
                    content.index,
                    range,
                ).then((result) => {
                    if (result.ok) {
                        setPendingPassage(result.passage);
                        setPassageError(null);
                    } else {
                        setPendingPassage(null);
                        setPassageError(
                            translation.get(
                                result.reason === 'mismatch'
                                    ? 'passage-mismatch'
                                    : 'passage-select',
                            ),
                        );
                    }
                });
                return;
            }
        };

        const docs = view.renderer?.getContents?.() ?? [];
        for (const content of docs) {
            content.doc.addEventListener('pointerup', readSelection);
            content.doc.addEventListener('keyup', readSelection);
        }
        const onLoad = () => {
            const loaded = view.renderer?.getContents?.() ?? [];
            for (const content of loaded) {
                content.doc.addEventListener('pointerup', readSelection);
                content.doc.addEventListener('keyup', readSelection);
            }
        };
        view.addEventListener('load', onLoad);
        return () => {
            view.removeEventListener('load', onLoad);
            for (const content of view.renderer?.getContents?.() ?? []) {
                content.doc.removeEventListener('pointerup', readSelection);
                content.doc.removeEventListener('keyup', readSelection);
            }
        };
    }, [activeAnnotation, passageMode]);

    useEffect(() => {
        if (!canWrite || passageMode || activeAnnotation || loading) {
            return;
        }

        const view = viewRef.current;
        if (!view) {
            return;
        }

        const readSelection = () => {
            const contents = view.renderer?.getContents?.() ?? [];
            for (const content of contents) {
                const selection = content.doc.getSelection();
                if (!selection || selection.rangeCount === 0) {
                    continue;
                }
                const range = selection.getRangeAt(0);
                if (range.collapsed) {
                    continue;
                }
                const result = captureNewHighlight(
                    content.doc,
                    content.index,
                    range,
                );
                setCreateOpen(true);
                if (result.ok) {
                    setPendingCreate(result.passage);
                    setCreateError(null);
                } else {
                    setPendingCreate(null);
                    setCreateError(translation.get('passage-select'));
                }
                return;
            }
        };

        const docs = view.renderer?.getContents?.() ?? [];
        for (const content of docs) {
            content.doc.addEventListener('pointerup', readSelection);
            content.doc.addEventListener('keyup', readSelection);
        }
        const onLoad = () => {
            const loaded = view.renderer?.getContents?.() ?? [];
            for (const content of loaded) {
                content.doc.addEventListener('pointerup', readSelection);
                content.doc.addEventListener('keyup', readSelection);
            }
        };
        view.addEventListener('load', onLoad);
        return () => {
            view.removeEventListener('load', onLoad);
            for (const content of view.renderer?.getContents?.() ?? []) {
                content.doc.removeEventListener('pointerup', readSelection);
                content.doc.removeEventListener('keyup', readSelection);
            }
        };
    }, [activeAnnotation, canWrite, loading, passageMode]);

    const refreshDetail = useCallback(async () => {
        if (!id) {
            return;
        }
        await queryClient.invalidateQueries({
            queryKey: libraryDetailQueryKey(collection, id),
        });
        await queryClient.invalidateQueries({ queryKey: ['all-annotations'] });
    }, [collection, id, queryClient]);

    const saveAnnotation = useCallback(
        async (payload: {
            note?: string | null;
            text?: string;
            pos0?: string;
            pos1?: string;
            chapter?: string;
        }) => {
            const revision = detailQuery.data?.item.metadata_revision;
            const annotationId = activeAnnotation?.id;
            if (!id || !revision || !annotationId) {
                return;
            }
            setSaving(true);
            try {
                await api.updateAnnotation(id, annotationId, payload, revision);
                await refreshDetail();
                const next = queryClient.getQueryData<LibraryDetailData>(
                    libraryDetailQueryKey(collection, id),
                );
                const updated = [
                    ...(next?.highlights ?? []),
                    ...(next?.bookmarks ?? []),
                ].find((item) => item.id === annotationId);
                if (updated) {
                    showAnnotation(updated);
                }
                setPassageMode(false);
                setPendingPassage(null);
                setPassageError(null);
            } catch {
                setPassageError(
                    translation.get('toast-update-annotation-error'),
                );
            } finally {
                setSaving(false);
            }
        },
        [
            activeAnnotation?.id,
            collection,
            detailQuery.data?.item.metadata_revision,
            id,
            queryClient,
            refreshDetail,
            showAnnotation,
        ],
    );

    const clearCreate = useCallback(() => {
        setCreateOpen(false);
        setPendingCreate(null);
        setCreateNote('');
        setCreateError(null);
    }, []);

    const saveHighlight = useCallback(async () => {
        const revision = detailQuery.data?.item.metadata_revision;
        if (!id || !revision || !pendingCreate) {
            return;
        }
        setSaving(true);
        try {
            const note = createNote.trim();
            await api.createAnnotation(
                id,
                {
                    text: pendingCreate.text,
                    pos0: pendingCreate.pos0,
                    pos1: pendingCreate.pos1,
                    chapter: chapterLabel || undefined,
                    note: note || undefined,
                },
                revision,
            );
            await refreshDetail();
            clearCreate();
        } catch {
            setCreateError(translation.get('toast-create-annotation-error'));
        } finally {
            setSaving(false);
        }
    }, [
        chapterLabel,
        clearCreate,
        createNote,
        detailQuery.data?.item.metadata_revision,
        id,
        pendingCreate,
        refreshDetail,
    ]);

    const handleAnnotationSelect = useCallback(
        async (annotation: LibraryAnnotation) => {
            setDrawerOpen(false);
            const view = viewRef.current;
            if (!view) {
                return;
            }
            await pulseHighlight(annotation.id);
            const target = await resolveAnnotationTarget(view, annotation);
            if (target !== null) {
                goTo(target);
            }
        },
        [goTo, pulseHighlight, viewRef],
    );

    const settingsProps = useMemo<ReaderSettingsPanelProps>(
        () => ({
            fontSize,
            lineSpacing,
            wordSpacing,
            leftMargin,
            rightMargin,
            topMargin,
            bottomMargin,
            hyphenation,
            floatingPunctuation,
            embeddedFonts,
            onResetBookDefaults: resetToBookDefaults,
            canResetBookDefaults: hasBookOverrides,
            onResetKoShelfDefaults: resetToKoShelfDefaults,
            canResetKoShelfDefaults: hasKoShelfOverrides,
            hasDistinctBookDefaults,
        }),
        [
            fontSize,
            lineSpacing,
            wordSpacing,
            leftMargin,
            rightMargin,
            topMargin,
            bottomMargin,
            hyphenation,
            floatingPunctuation,
            embeddedFonts,
            resetToBookDefaults,
            hasBookOverrides,
            resetToKoShelfDefaults,
            hasKoShelfOverrides,
            hasDistinctBookDefaults,
        ],
    );

    const displayFraction = scrubber.dragFraction ?? location?.fraction ?? 0;
    const progressPercent = Math.round(displayFraction * 100);
    const hasError = error !== null;

    return (
        <div className="fixed inset-0 z-50 flex flex-col bg-background">
            <ReaderHeader
                title={title}
                chapterLabel={chapterLabel}
                backHref={backHref}
                onBackClick={handleBackClick}
                settingsProps={settingsProps}
                onDrawerOpen={() => setDrawerOpen(true)}
            />

            <main className="flex-1 relative overflow-hidden bg-background">
                {loading && !error && (
                    <div className="absolute inset-0 flex items-center justify-center">
                        <LoadingSpinner
                            size="lg"
                            srLabel={translation.get('reader.loading')}
                        />
                    </div>
                )}

                {hasError && <PageErrorState error={error} layout="overlay" />}

                <div
                    ref={containerRef}
                    className="w-full bg-background"
                    style={{
                        height: `max(0px, calc(100% - ${topMargin.value}px - ${bottomMargin.value}px))`,
                        marginTop: `${topMargin.value}px`,
                        visibility: loading ? 'hidden' : 'visible',
                    }}
                />

                {createOpen && canWrite && !passageMode && !activeAnnotation && (
                    <ReaderHighlightCreate
                        quote={pendingCreate?.text ?? null}
                        note={createNote}
                        saving={saving}
                        error={createError}
                        onNoteChange={setCreateNote}
                        onCancel={clearCreate}
                        onSave={() =>
                            guardedAction(() => {
                                void saveHighlight();
                            })
                        }
                    />
                )}
                <ReaderAnnotationEditor
                    key={activeAnnotation?.id ?? 'none'}
                    annotation={activeAnnotation}
                    canWrite={canWrite}
                    passageMode={passageMode && canWrite}
                    passageReady={pendingPassage !== null}
                    saving={saving}
                    error={passageError}
                    onDismiss={() => {
                        setPassageMode(false);
                        setPendingPassage(null);
                        setPassageError(null);
                        dismissAnnotation();
                    }}
                    onSaveNote={(note) =>
                        guardedAction(() => {
                            void saveAnnotation({ note });
                        })
                    }
                    onStartPassage={() => {
                        setPassageMode(true);
                        setPendingPassage(null);
                        setPassageError(null);
                    }}
                    onCancelPassage={() => {
                        setPassageMode(false);
                        setPendingPassage(null);
                        setPassageError(null);
                    }}
                    onSavePassage={() => {
                        if (!pendingPassage) {
                            return;
                        }
                        guardedAction(() => {
                            void saveAnnotation({
                                text: pendingPassage.text,
                                pos0: pendingPassage.pos0,
                                pos1: pendingPassage.pos1,
                                chapter: chapterLabel || undefined,
                            });
                        });
                    }}
                />
                <EditWarningModal
                    open={warningOpen}
                    onAcknowledge={acknowledge}
                    onCancel={cancel}
                />
            </main>

            {!hasError && (
                <ReaderScrubber
                    trackRef={scrubber.trackRef}
                    dragging={scrubber.dragging}
                    progressPercent={progressPercent}
                    onPrev={handlePrev}
                    onNext={handleNext}
                    onScrubStart={scrubber.handleScrubStart}
                    onScrubMove={scrubber.handleScrubMove}
                    onScrubEnd={scrubber.handleScrubEnd}
                />
            )}

            {!hasError && (
                <ReaderDrawerPanel
                    open={drawerOpen}
                    onClose={() => setDrawerOpen(false)}
                    toc={toc}
                    highlights={highlights}
                    bookmarks={bookmarks}
                    currentChapter={chapterLabel}
                    currentChapterHref={chapterHref}
                    currentSectionIndex={currentSectionIndex}
                    onTocSelect={handleTocSelect}
                    onHighlightSelect={handleAnnotationSelect}
                    onBookmarkSelect={handleAnnotationSelect}
                />
            )}
        </div>
    );
}
