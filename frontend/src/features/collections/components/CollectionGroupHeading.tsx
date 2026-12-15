type CollectionGroupHeadingProps = {
    title: string;
    description: string;
};

export function CollectionGroupHeading({
    title,
    description,
}: CollectionGroupHeadingProps) {
    return (
        <div>
            <h2 className="text-xl font-semibold">{title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        </div>
    );
}
