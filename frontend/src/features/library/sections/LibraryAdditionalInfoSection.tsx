import { LuArrowUpRight, LuBuilding2, LuHash } from 'react-icons/lu';

import { translation } from '../../../shared/i18n';
import { MetricCard } from '../../../shared/ui/cards/MetricCard';
import { CollapsibleSection } from '../../../shared/ui/sections/CollapsibleSection';
import type { ExternalIdentifier } from '../api/library-data';

type LibraryAdditionalInfoSectionProps = {
    publisher: string | null;
    identifiers: ExternalIdentifier[];
    visible: boolean;
    onToggle: () => void;
};

export function LibraryAdditionalInfoSection({
    publisher,
    identifiers,
    visible,
    onToggle,
}: LibraryAdditionalInfoSectionProps) {
    return (
        <CollapsibleSection
            sectionKey="additional-info"
            defaultVisible={false}
            title={translation.get('additional-information')}
            visible={visible}
            onToggle={onToggle}
            contentClassName="mb-8"
        >
            <div className="space-y-6">
                {publisher !== null && (
                    <MetricCard
                        variant="inline"
                        size="sm"
                        icon={LuBuilding2}
                        iconContainerClassName="bg-indigo-500/20 dark:bg-linear-to-br dark:from-indigo-500 dark:to-indigo-600"
                        iconClassName="text-indigo-600 dark:text-foreground"
                        value={publisher}
                        label={translation.get('publisher')}
                    />
                )}

                {identifiers.length > 0 && (
                    <div className="bg-card border border-border rounded-lg p-6">
                        <h4 className="text-lg font-semibold text-foreground mb-4 flex items-center">
                            <div className="w-8 h-8 bg-purple-500/20 dark:bg-linear-to-br dark:from-purple-500 dark:to-purple-600 rounded-lg flex items-center justify-center mr-3">
                                <LuHash
                                    className="w-4 h-4 text-purple-600 dark:text-foreground"
                                    aria-hidden="true"
                                />
                            </div>
                            {translation.get('book-identifiers')}
                        </h4>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {identifiers.map((identifier) => {
                                const key = `${identifier.scheme}:${identifier.value}`;
                                const linkable = Boolean(identifier.url);

                                if (linkable) {
                                    return (
                                        <a
                                            key={key}
                                            href={identifier.url ?? undefined}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="group relative bg-muted border border-input rounded-lg p-4 hover:border-primary-500 dark:hover:border-primary-400 hover:bg-muted transition-all duration-200 shadow-xs hover:shadow-md"
                                        >
                                            <div className="flex items-center justify-between mb-2">
                                                <div className="text-sm font-medium text-primary-600 dark:text-primary-300 uppercase tracking-wide group-hover:text-primary-700 dark:group-hover:text-primary-200">
                                                    {identifier.display_scheme}
                                                </div>
                                                <div className="text-muted-foreground transform translate-x-1 group-hover:translate-x-0 transition-all duration-200">
                                                    <LuArrowUpRight
                                                        className="w-4 h-4"
                                                        aria-hidden="true"
                                                    />
                                                </div>
                                            </div>
                                            <div className="text-sm text-muted-foreground font-mono break-all group-hover:text-gray-900 dark:group-hover:text-white transition-colors duration-200">
                                                {identifier.value}
                                            </div>
                                        </a>
                                    );
                                }

                                return (
                                    <div
                                        key={key}
                                        className="bg-muted border border-input rounded-lg p-4 shadow-xs"
                                    >
                                        <div className="text-sm font-medium text-primary-600 dark:text-primary-300 uppercase tracking-wide mb-2">
                                            {identifier.display_scheme}
                                        </div>
                                        <div className="text-sm text-muted-foreground font-mono break-all">
                                            {identifier.value}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}
            </div>
        </CollapsibleSection>
    );
}
