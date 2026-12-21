import { useQuery } from '@tanstack/react-query';

import { api } from '../../../shared/api';
import { translation } from '../../../shared/i18n';
import { CollapsibleSection } from '../../../shared/ui/sections/CollapsibleSection';
import type { StatisticsScope } from '../api/statistics-data';
import { GenreChordChart } from '../components/GenreChordChart';
import type { SectionName } from '../model/statistics-model';

type GenreLinksSectionProps = {
    visible: boolean;
    onToggle: (sectionName: SectionName) => void;
    scope: StatisticsScope;
};

export function GenreLinksSection({
    visible,
    onToggle,
    scope,
}: GenreLinksSectionProps) {
    const query = useQuery({
        queryKey: ['genre-links', scope],
        queryFn: () => api.getGenreLinks(scope),
    });
    const data = query.data;
    const hasGenres = (data?.genres.length ?? 0) > 0;

    return (
        <CollapsibleSection
            sectionKey="genre-links"
            title={translation.get('genre-links')}
            visible={visible}
            onToggle={() => onToggle('genre-links')}
        >
            <div className="mb-8">
                <p className="mb-4 text-sm text-muted-foreground">
                    {translation.get('genre-links-description')}
                </p>
                {query.isError ? (
                    <p className="text-sm text-muted-foreground">
                        {translation.get('genre-links-error')}
                    </p>
                ) : !data ? (
                    <p className="text-sm text-muted-foreground">
                        {translation.get('genre-links-loading')}
                    </p>
                ) : hasGenres ? (
                    <GenreChordChart genres={data.genres} links={data.links} />
                ) : (
                    <p className="text-sm text-muted-foreground">
                        {translation.get('genre-links-empty')}
                    </p>
                )}
            </div>
        </CollapsibleSection>
    );
}
