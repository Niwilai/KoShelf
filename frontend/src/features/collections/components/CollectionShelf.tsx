import type { ReactNode } from 'react';

import { CollapsibleSection } from '../../../shared/ui/sections/CollapsibleSection';

export const collectionGridClassName =
    'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-8 gap-4 md:gap-6 mb-6 md:mb-8';

type CollectionShelfProps = {
    sectionKey: string;
    title: string;
    count: number;
    description?: string;
    visible: boolean;
    onToggle: () => void;
    children: ReactNode;
};

export function CollectionShelf({
    sectionKey,
    title,
    count,
    description,
    visible,
    onToggle,
    children,
}: CollectionShelfProps) {
    return (
        <CollapsibleSection
            sectionKey={sectionKey}
            accentClass="bg-linear-to-b from-primary-400 to-primary-600"
            title={title}
            titleBadge={
                <span className="bg-linear-to-r from-primary-500 to-primary-600 text-white text-sm px-3 py-1 rounded-full shadow-md font-medium">
                    {count}
                </span>
            }
            visible={visible}
            onToggle={onToggle}
        >
            {description && (
                <p className="mb-4 text-sm text-gray-500 dark:text-dark-400">
                    {description}
                </p>
            )}
            {children}
        </CollapsibleSection>
    );
}
