import type { ReactNode } from 'react';
import { LuChevronDown } from 'react-icons/lu';

import { translation } from '../../i18n';

type CollapsibleSectionProps = {
    sectionKey: string;
    title: string;
    titleBadge?: ReactNode;
    defaultVisible?: boolean;
    visible: boolean;
    onToggle: () => void;
    controls?: ReactNode;
    controlsClassName?: string;
    contentClassName?: string;
    children: ReactNode;
};

export function CollapsibleSection({
    sectionKey,
    title,
    titleBadge,
    defaultVisible = true,
    visible,
    onToggle,
    controls,
    controlsClassName = 'space-x-3',
    contentClassName,
    children,
}: CollapsibleSectionProps) {
    const containerClassName = [contentClassName, visible ? '' : 'hidden']
        .filter(Boolean)
        .join(' ');
    const action = translation.get(visible ? 'toggle.hide' : 'toggle.show');

    return (
        <section
            data-name={sectionKey}
            data-default-visible={defaultVisible ? 'true' : 'false'}
        >
            <div className="group relative mb-4 md:mb-6">
                <button
                    type="button"
                    className="absolute inset-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500"
                    aria-expanded={visible}
                    aria-label={`${title}. ${action}`}
                    data-section-toggle-button
                    onClick={onToggle}
                />
                <div className="pointer-events-none relative z-10 flex items-center gap-3 py-2">
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                        <h2
                            id={`${sectionKey}-heading`}
                            className="text-base font-semibold text-foreground md:text-lg"
                        >
                            {title}
                        </h2>
                        {titleBadge}
                        <span
                            aria-hidden="true"
                            className="h-px min-w-4 flex-1 bg-border transition-colors group-hover:bg-foreground/30"
                        />
                    </div>
                    <div
                        className={`pointer-events-none flex shrink-0 items-center ${controlsClassName}`}
                    >
                        {controls && (
                            <div
                                className={`pointer-events-auto flex items-center ${controlsClassName}`}
                            >
                                {controls}
                            </div>
                        )}
                        <span
                            aria-hidden="true"
                            className={`inline-flex items-center gap-1 text-2xs font-medium text-muted-foreground transition-colors group-hover:text-foreground ${visible ? '' : '[&>svg]:-rotate-90'}`}
                        >
                            <span className="hidden sm:inline">{action}</span>
                            <LuChevronDown className="h-3 w-3 shrink-0 transition-transform duration-200" />
                        </span>
                    </div>
                </div>
            </div>

            <div id={`${sectionKey}Container`} className={containerClassName}>
                {children}
            </div>
        </section>
    );
}
