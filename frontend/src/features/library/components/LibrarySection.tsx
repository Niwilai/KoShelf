import { CollapsibleSection } from '../../../shared/ui/sections/CollapsibleSection';
import type { LibraryListItem } from '../api/library-data';
import type {
    LibraryCollection,
    LibrarySectionKey,
} from '../model/library-model';
import { LibraryCard } from './LibraryCard';

type LibrarySectionProps = {
    sectionKey: LibrarySectionKey;
    title: string;
    items: LibraryListItem[];
    collection: LibraryCollection;
    visible: boolean;
    onToggle: () => void;
    showGoodreadsRating?: boolean;
};

const SECTION_BADGES: Record<LibrarySectionKey, string> = {
    reading: 'from-primary-500 to-primary-600',
    abandoned: 'from-orange-400 to-orange-600',
    dnf: 'from-slate-500 to-slate-600',
    completed: 'from-green-500 to-green-600',
    unread: 'from-orange-500 to-orange-600',
};

const DEFAULT_VISIBILITY: Record<LibrarySectionKey, boolean> = {
    reading: true,
    abandoned: false,
    dnf: false,
    completed: true,
    unread: true,
};

export function LibrarySection({
    sectionKey,
    title,
    items,
    collection,
    visible,
    onToggle,
    showGoodreadsRating = false,
}: LibrarySectionProps) {
    const badgeClass = SECTION_BADGES[sectionKey];

    return (
        <CollapsibleSection
            sectionKey={sectionKey}
            defaultVisible={DEFAULT_VISIBILITY[sectionKey]}
            title={title}
            titleBadge={
                <span
                    className={`bg-linear-to-r ${badgeClass} text-white text-sm px-3 py-1 rounded-full shadow-md font-medium`}
                >
                    {items.length}
                </span>
            }
            visible={visible}
            onToggle={onToggle}
        >
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 2xl:grid-cols-9 gap-4 md:gap-6 mb-6 md:mb-8">
                {items.map((item) => (
                    <LibraryCard
                        key={item.id}
                        item={item}
                        collection={collection}
                        sectionKey={sectionKey}
                        showGoodreadsRating={showGoodreadsRating}
                    />
                ))}
            </div>
        </CollapsibleSection>
    );
}
