import { translation } from '../../../shared/i18n';
import { Button } from '../../../shared/ui/button/Button';

type ReaderHighlightCreateProps = {
    quote: string | null;
    note: string;
    saving: boolean;
    error: string | null;
    onNoteChange: (note: string) => void;
    onCancel: () => void;
    onSave: () => void;
};

export function ReaderHighlightCreate({
    quote,
    note,
    saving,
    error,
    onNoteChange,
    onCancel,
    onSave,
}: ReaderHighlightCreateProps) {
    return (
        <div className="absolute inset-x-0 bottom-16 z-30 mx-auto flex max-w-lg flex-col gap-3 rounded-2xl border border-border bg-popover/95 p-4 text-popover-foreground shadow-2xl backdrop-blur-xl">
            <p className="text-sm text-foreground">
                {translation.get('create-highlight-hint')}
            </p>
            {quote && (
                <blockquote className="text-sm leading-relaxed text-foreground whitespace-pre-wrap">
                    {quote}
                </blockquote>
            )}
            <label className="block space-y-2">
                <span className="text-sm font-medium text-foreground">
                    {translation.get('my-note')}
                </span>
                <textarea
                    value={note}
                    onChange={(event) => onNoteChange(event.target.value)}
                    rows={3}
                    className="w-full resize-y rounded-xl border border-border bg-muted px-3 py-2 text-foreground"
                />
            </label>
            {error && (
                <p role="alert" className="text-sm text-red-600">
                    {error}
                </p>
            )}
            <div className="flex justify-end gap-2">
                <Button variant="ghost" onClick={onCancel} disabled={saving}>
                    {translation.get('cancel')}
                </Button>
                <Button onClick={onSave} disabled={saving || !quote}>
                    {translation.get('save-highlight')}
                </Button>
            </div>
        </div>
    );
}
