import type { ReactNode } from 'react';
import { LuChevronDown } from 'react-icons/lu';

import { translation } from '../../i18n';
import { buttonVariants } from '../button/button-variants';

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
            <div className="relative mb-4 flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-3 py-2 shadow-xs md:mb-6">
                <button
                    type="button"
                    className="absolute inset-0 cursor-pointer rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500"
                    aria-expanded={visible}
                    aria-label={`${title}. ${action}`}
                    data-section-toggle-button
                    onClick={onToggle}
                />
                <div className="pointer-events-none relative z-10 flex min-w-0 items-center gap-3">
                    <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
                        <h2
                            id={`${sectionKey}-heading`}
                            className="text-base font-semibold text-foreground md:text-lg"
                        >
                            {title}
                        </h2>
                        {titleBadge}
                    </div>
                </div>
                <div
                    className={`pointer-events-none relative z-10 flex shrink-0 items-center ${controlsClassName}`}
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
                        className={buttonVariants({
                            variant: 'neutral',
                            size: 'xs',
                            className: `text-2xs! [&>svg]:transition-transform [&>svg]:duration-200 ${visible ? '' : '[&>svg]:-rotate-90'}`,
                        })}
                    >
                        <span className="hidden text-2xs sm:inline">
                            {action}
                        </span>
                        <LuChevronDown className="h-3 w-3 shrink-0" />
                    </span>
                </div>
            </div>

            <div id={`${sectionKey}Container`} className={containerClassName}>
                {children}
            </div>
        </section>
    );
}
