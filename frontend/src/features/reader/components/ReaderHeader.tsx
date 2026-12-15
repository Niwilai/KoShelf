import { LuArrowLeft, LuList } from 'react-icons/lu';
import { Link } from 'react-router';

import { translation } from '../../../shared/i18n';
import { Button } from '../../../shared/ui/button/Button';
import {
    ReaderSettingsPanel,
    type ReaderSettingsPanelProps,
} from './ReaderSettingsPanel';

type ReaderHeaderProps = {
    title: string;
    chapterLabel: string;
    backHref: string;
    onBackClick: (event: React.MouseEvent<HTMLAnchorElement>) => void;
    settingsProps: ReaderSettingsPanelProps;
    onDrawerOpen: () => void;
};

export function ReaderHeader({
    title,
    chapterLabel,
    backHref,
    onBackClick,
    settingsProps,
    onDrawerOpen,
}: ReaderHeaderProps) {
    return (
        <header className="relative z-10 flex items-center justify-between h-[70px] md:h-[80px] px-4 md:px-6 border-b border-border bg-background/90 backdrop-blur-xs shrink-0">
            <div className="flex items-center min-w-0 flex-1">
                <Link
                    to={backHref}
                    onClick={onBackClick}
                    className="text-primary-400 hover:text-primary-300 transition-colors shrink-0"
                    aria-label={translation.get('go-back.aria-label')}
                >
                    <LuArrowLeft
                        className="w-7 h-7 md:-mr-1"
                        aria-hidden="true"
                    />
                </Link>

                <div className="h-8 w-px bg-border mx-3 md:mx-6"></div>

                <div className="min-w-0 flex-1">
                    <h1 className="text-lg md:text-2xl font-bold text-foreground truncate">
                        {title}
                    </h1>
                    {chapterLabel && (
                        <p className="text-sm font-medium text-muted-foreground truncate">
                            {chapterLabel}
                        </p>
                    )}
                </div>
            </div>

            <div className="flex items-center space-x-2 shrink-0 ml-3">
                <ReaderSettingsPanel {...settingsProps} />

                <Button
                    variant="neutral"
                    icon={LuList}
                    label={translation.get('reader-drawer.label')}
                    aria-label={translation.get('reader-drawer.aria-label')}
                    onClick={onDrawerOpen}
                />
            </div>
        </header>
    );
}
