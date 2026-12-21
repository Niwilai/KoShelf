import { useState } from 'react';
import { LuNotebookPen } from 'react-icons/lu';

import { translation } from '../../../shared/i18n';
import { Button } from '../../../shared/ui/button/Button';
import { CloseButton } from '../../../shared/ui/button/CloseButton';
import { ModalShell } from '../../../shared/ui/modal/ModalShell';
import type { LibraryAnnotation } from '../../library/api/library-data';

type ReaderAnnotationEditorProps = {
    annotation: LibraryAnnotation | null;
    canWrite: boolean;
    passageMode: boolean;
    passageReady: boolean;
    saving: boolean;
    error: string | null;
    onDismiss: () => void;
    onSaveNote: (note: string | null) => void | Promise<void>;
    onStartPassage: () => void;
    onCancelPassage: () => void;
    onSavePassage: () => void | Promise<void>;
};

export function ReaderAnnotationEditor({
    annotation,
    canWrite,
    passageMode,
    passageReady,
    saving,
    error,
    onDismiss,
    onSaveNote,
    onStartPassage,
    onCancelPassage,
    onSavePassage,
}: ReaderAnnotationEditorProps) {
    const [draftNote, setDraftNote] = useState(annotation?.note ?? '');
    const isHighlight = annotation?.drawer != null;
    const open = annotation !== null;

    if (open && passageMode) {
        return (
            <div className="absolute inset-x-0 bottom-16 z-30 mx-auto flex max-w-lg flex-col gap-3 rounded-2xl border border-border bg-popover/95 p-4 text-popover-foreground shadow-2xl backdrop-blur-xl">
                <p className="text-sm text-foreground">
                    {translation.get('change-passage-hint')}
                </p>
                {error && (
                    <p role="alert" className="text-sm text-red-600">
                        {error}
                    </p>
                )}
                <div className="flex justify-end gap-2">
                    <Button
                        variant="ghost"
                        onClick={onCancelPassage}
                        disabled={saving}
                    >
                        {translation.get('cancel')}
                    </Button>
                    <Button
                        onClick={() => void onSavePassage()}
                        disabled={saving || !passageReady}
                    >
                        {translation.get('save-passage')}
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <ModalShell
            open={open}
            onClose={onDismiss}
            cardClassName="max-w-lg max-h-[80vh] overflow-y-auto bg-popover/95 text-popover-foreground backdrop-blur-xl border border-border rounded-2xl shadow-2xl"
            showCloseButton={false}
        >
            <div className="relative p-6 pb-4">
                <CloseButton
                    onClick={onDismiss}
                    className="absolute top-4 right-4 rounded-full p-2 z-20"
                />
                <div className="flex items-center gap-3 pr-8">
                    <div className="w-10 h-10 bg-primary-500/20 dark:bg-linear-to-br dark:from-primary-500 dark:to-primary-600 rounded-xl flex items-center justify-center shrink-0">
                        <LuNotebookPen
                            className="w-5 h-5 text-primary-600 dark:text-foreground"
                            aria-hidden="true"
                        />
                    </div>
                    <h3 className="text-lg font-bold text-foreground">
                        {translation.get(
                            isHighlight ? 'edit-highlight' : 'edit-note',
                        )}
                    </h3>
                </div>
            </div>

            <div className="space-y-4 px-6 pb-6">
                {annotation?.text && (
                    <blockquote className="text-foreground leading-relaxed whitespace-pre-wrap">
                        {annotation.text}
                    </blockquote>
                )}

                {passageMode ? (
                    <p className="text-sm text-muted-foreground">
                        {translation.get('change-passage-hint')}
                    </p>
                ) : canWrite ? (
                    <label className="block space-y-2">
                        <span className="text-sm font-medium text-foreground">
                            {translation.get('my-note')}
                        </span>
                        <textarea
                            value={draftNote}
                            onChange={(event) =>
                                setDraftNote(event.target.value)
                            }
                            rows={4}
                            className="w-full resize-y rounded-xl border border-border bg-muted px-3 py-2 text-foreground"
                        />
                    </label>
                ) : (
                    annotation?.note && (
                        <div className="bg-muted rounded-xl p-4 border border-border">
                            <p className="text-foreground leading-relaxed whitespace-pre-wrap">
                                {annotation.note}
                            </p>
                        </div>
                    )
                )}

                {error && (
                    <p role="alert" className="text-sm text-red-600">
                        {error}
                    </p>
                )}

                {canWrite && (
                    <div className="flex flex-wrap justify-end gap-2">
                        {passageMode ? (
                            <>
                                <Button
                                    variant="ghost"
                                    onClick={onCancelPassage}
                                    disabled={saving}
                                >
                                    {translation.get('cancel')}
                                </Button>
                                <Button
                                    onClick={() => void onSavePassage()}
                                    disabled={saving || !passageReady}
                                >
                                    {translation.get('save-passage')}
                                </Button>
                            </>
                        ) : (
                            <>
                                {isHighlight && (
                                    <Button
                                        variant="neutral"
                                        onClick={onStartPassage}
                                        disabled={saving}
                                    >
                                        {translation.get('change-passage')}
                                    </Button>
                                )}
                                <Button
                                    onClick={() =>
                                        void onSaveNote(
                                            draftNote.trim() || null,
                                        )
                                    }
                                    disabled={saving}
                                >
                                    {translation.get('save')}
                                </Button>
                            </>
                        )}
                    </div>
                )}
            </div>
        </ModalShell>
    );
}
