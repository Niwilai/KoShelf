import { useState } from 'react';
import { Link } from 'react-router';
import {
    LuBookOpen,
    LuClock3,
    LuFileText,
    LuHash,
    LuNotebookPen,
} from 'react-icons/lu';

import { translation } from '../../../shared/i18n';
import type { AllAnnotationsEntry } from '../../../shared/contracts';
import { formatAnnotationDatetime } from '../../library/lib/library-detail-formatters';
import {
    colorQuoteBarGradient,
    DRAWER_ICONS,
    highlightTextClass,
} from '../../library/lib/highlight-constants';
import { buildRoutePath } from '../../../app/routes/route-registry';
import { createDetailReturnState } from '../../../shared/lib/navigation/detail-return-state';
import { isReaderFormatSupported } from '../../reader/lib/reader-format-support';
import {
    annotationPassageEditHref,
    annotationReaderHref,
} from '../../library/lib/library-reader-links';
import { Button } from '../../../shared/ui/button/Button';

type NotesAnnotationCardProps = {
    annotation: AllAnnotationsEntry;
    hasFiles?: boolean;
    canWrite?: boolean;
    onSaveNote?: (note: string | null) => void | Promise<void>;
};

export function NotesAnnotationCard({
    annotation,
    hasFiles,
    canWrite = false,
    onSaveNote,
}: NotesAnnotationCardProps) {
    const [editingNote, setEditingNote] = useState(false);
    const [draftNote, setDraftNote] = useState(annotation.note ?? '');
    const [saving, setSaving] = useState(false);
    const isHighlight = annotation.drawer != null;
    const hasText = annotation.text != null;
    const hasNote = annotation.note != null;
    const formattedDate = formatAnnotationDatetime(annotation.datetime);
    const quoteBarClass = isHighlight
        ? colorQuoteBarGradient(annotation.color)
        : '';
    const DrawerIcon = isHighlight
        ? (DRAWER_ICONS[annotation.drawer ?? 'lighten'] ?? DRAWER_ICONS.lighten)
        : null;
    const highlightTextClassName = isHighlight
        ? highlightTextClass(annotation.drawer)
        : '';

    const detailRoute =
        annotation.item_content_type === 'comic'
            ? 'comics-detail'
            : 'books-detail';
    const detailHref = buildRoutePath(detailRoute as 'books-detail', {
        id: annotation.item_id,
    });
    const detailReturnState = createDetailReturnState('/notes');

    const readerRouteId =
        annotation.item_content_type === 'comic' ? 'comics-read' : 'books-read';
    const readerBaseHref =
        hasFiles && isReaderFormatSupported(annotation.item_format)
            ? buildRoutePath(readerRouteId as 'books-read', {
                  id: annotation.item_id,
              })
            : null;
    const readerHref = annotationReaderHref(
        readerBaseHref,
        isHighlight ? 'highlight' : 'bookmark',
        annotation.id,
    );
    const passageHref = isHighlight
        ? annotationPassageEditHref(readerHref)
        : undefined;

    return (
        <article className="bg-card border border-border rounded-lg overflow-hidden shadow-xs">
            {/* Book info header */}
            <Link
                to={detailHref}
                state={detailReturnState}
                className="flex items-center gap-3 px-4 py-3 bg-muted/70 border-b border-border hover:bg-muted transition-colors"
            >
                <img
                    src={annotation.item_cover_url}
                    alt=""
                    className="w-8 h-11 rounded-sm object-cover shadow-xs shrink-0"
                />
                <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-foreground truncate">
                        {annotation.item_title}
                    </p>
                    {annotation.item_authors.length > 0 && (
                        <p className="text-xs text-muted-foreground truncate">
                            {annotation.item_authors.join(', ')}
                        </p>
                    )}
                </div>
            </Link>

            {/* Annotation metadata */}
            <div className="flex items-center justify-between text-sm font-medium text-muted-foreground px-4 py-2.5 border-b border-gray-100/50 dark:border-dark-700/30">
                <div className="flex items-center gap-3 min-w-0">
                    {DrawerIcon && (
                        <span className="hidden sm:inline-flex items-center justify-center px-2 py-1 rounded-md text-xs bg-muted text-muted-foreground">
                            <DrawerIcon
                                className="w-3.5 h-3.5"
                                aria-hidden="true"
                            />
                        </span>
                    )}
                    {annotation.chapter && (
                        <span className="inline-flex items-center min-w-0">
                            <LuFileText
                                className="w-4 h-4 mr-1 text-primary-400 shrink-0"
                                aria-hidden="true"
                            />
                            <span className="truncate">
                                {annotation.chapter}
                            </span>
                        </span>
                    )}
                    {typeof annotation.pageno === 'number' && (
                        <span className="hidden sm:inline-flex items-center">
                            <LuHash
                                className="w-4 h-4 mr-1 text-primary-400"
                                aria-hidden="true"
                            />
                            {translation.get('page-number', annotation.pageno)}
                        </span>
                    )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                    {formattedDate && (
                        <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs bg-muted text-muted-foreground">
                            <LuClock3
                                className="w-3.5 h-3.5"
                                aria-hidden="true"
                            />
                            {formattedDate}
                        </span>
                    )}
                    {readerHref && (
                        <Link
                            to={readerHref}
                            title={translation.get('open-at-annotation')}
                            aria-label={translation.get('open-at-annotation')}
                            className="inline-flex items-center justify-center gap-1.5 w-8 h-8 sm:w-auto sm:h-auto px-0 sm:px-2.5 py-1 rounded-md text-xs font-medium text-primary-600 dark:text-primary-300 bg-primary-500/10 hover:bg-primary-500/20 border border-primary-500/20 hover:border-primary-500/30 transition-colors"
                        >
                            <LuBookOpen
                                className="w-3.5 h-3.5"
                                aria-hidden="true"
                            />
                            <span className="hidden sm:inline">
                                {translation.get('open-in-reader')}
                            </span>
                        </Link>
                    )}
                </div>
            </div>

            {/* Content body */}
            {(hasText || hasNote || editingNote) && (
                <div className="p-5">
                    {hasText && (
                        <div className="relative">
                            <div
                                className={`absolute top-0 left-0 w-1 h-full bg-linear-to-b ${quoteBarClass} rounded-full`}
                            />
                            <blockquote className="text-foreground text-base leading-relaxed pl-5 font-light whitespace-pre-wrap">
                                {highlightTextClassName ? (
                                    <span
                                        className={highlightTextClassName}
                                        style={{
                                            boxDecorationBreak: 'clone',
                                            WebkitBoxDecorationBreak: 'clone',
                                        }}
                                    >
                                        {annotation.text}
                                    </span>
                                ) : (
                                    annotation.text
                                )}
                            </blockquote>
                        </div>
                    )}

                    {(hasNote || editingNote) && (
                        <div className={hasText ? 'mt-5' : ''}>
                            {isHighlight && hasText && (
                                <div className="flex items-center mb-3">
                                    <div className="h-px bg-border grow mr-3" />
                                    <div className="flex items-center space-x-2">
                                        <div className="w-5 h-5 bg-primary-500/20 dark:bg-linear-to-br dark:from-primary-500 dark:to-primary-600 rounded-full flex items-center justify-center">
                                            <LuNotebookPen
                                                className="w-2.5 h-2.5 text-primary-600 dark:text-foreground"
                                                aria-hidden="true"
                                            />
                                        </div>
                                        <span className="text-xs font-medium text-primary-400 uppercase tracking-wider">
                                            {translation.get('my-note')}
                                        </span>
                                    </div>
                                    <div className="h-px bg-border grow ml-3" />
                                </div>
                            )}
                            {editingNote ? (
                                <textarea
                                    value={draftNote}
                                    onChange={(event) =>
                                        setDraftNote(event.target.value)
                                    }
                                    rows={4}
                                    className="w-full resize-y rounded-lg border border-border bg-muted px-3 py-2 text-sm text-foreground"
                                />
                            ) : (
                                <div className="bg-muted p-3.5 rounded-lg border border-border">
                                    <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">
                                        {annotation.note}
                                    </p>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}

            {canWrite && onSaveNote && (
                <div className="flex flex-wrap justify-end gap-2 px-5 pb-4">
                    {isHighlight && passageHref && (
                        <Link
                            to={passageHref}
                            className="inline-flex min-h-8 items-center px-2 text-xs font-medium text-muted-foreground hover:text-primary-600"
                        >
                            {translation.get('change-passage')}
                        </Link>
                    )}
                    {editingNote ? (
                        <>
                            <Button
                                variant="ghost"
                                size="xs"
                                disabled={saving}
                                onClick={() => {
                                    setEditingNote(false);
                                    setDraftNote(annotation.note ?? '');
                                }}
                            >
                                {translation.get('cancel')}
                            </Button>
                            <Button
                                size="xs"
                                disabled={saving}
                                onClick={() => {
                                    setSaving(true);
                                    void Promise.resolve(
                                        onSaveNote(draftNote.trim() || null),
                                    )
                                        .then(() => setEditingNote(false))
                                        .finally(() => setSaving(false));
                                }}
                            >
                                {translation.get('save')}
                            </Button>
                        </>
                    ) : (
                        <Button
                            variant="ghost"
                            size="xs"
                            onClick={() => {
                                setDraftNote(annotation.note ?? '');
                                setEditingNote(true);
                            }}
                        >
                            {translation.get(
                                hasNote ? 'edit-note' : 'add-note',
                            )}
                        </Button>
                    )}
                </div>
            )}

            {/* Bookmark without text or note — show type indicator */}
            {!isHighlight && !hasText && !hasNote && (
                <div className="px-5 py-4 text-sm text-muted-foreground italic">
                    {translation.get('page-bookmark')}
                </div>
            )}
        </article>
    );
}
