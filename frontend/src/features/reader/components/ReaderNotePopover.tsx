import { LuNotebookPen } from 'react-icons/lu';

import { translation } from '../../../shared/i18n';
import { CloseButton } from '../../../shared/ui/button/CloseButton';
import { ModalShell } from '../../../shared/ui/modal/ModalShell';

type ReaderNotePopoverProps = {
    open: boolean;
    note: string | null;
    onDismiss: () => void;
};

export function ReaderNotePopover({
    open,
    note,
    onDismiss,
}: ReaderNotePopoverProps) {
    return (
        <ModalShell
            open={open}
            onClose={onDismiss}
            cardClassName="max-w-sm max-h-[70vh] overflow-y-auto bg-popover/95 text-popover-foreground backdrop-blur-xl border border-border rounded-2xl shadow-2xl"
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
                        {translation.get('my-note')}
                    </h3>
                </div>
            </div>

            <div className="px-6 pb-6">
                <div className="bg-muted rounded-xl p-4 border border-border">
                    <p className="text-foreground leading-relaxed whitespace-pre-wrap">
                        {note}
                    </p>
                </div>
            </div>
        </ModalShell>
    );
}
