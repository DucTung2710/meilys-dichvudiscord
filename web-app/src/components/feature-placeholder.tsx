import { SiteHeader } from "@/components/site-header"

type FeaturePlaceholderProps = {
    title: string
    description: string
}

export function FeaturePlaceholder({
    title,
    description,
}: FeaturePlaceholderProps) {
    return (
        <>
            <SiteHeader title={title} />
            <div className="flex flex-1 flex-col">
                <div className="@container/main flex flex-1 flex-col">
                    <div className="flex flex-col gap-2 px-4 py-4 md:gap-2 md:px-6 md:py-6">
                        <h1 className="text-3xl font-bold">{title}</h1>
                        <p className="text-sm text-muted-foreground">
                            {description}
                        </p>
                    </div>
                    <div className="flex flex-1 items-center justify-center px-6 pb-12">
                        <p className="text-sm text-muted-foreground italic">
                            Feature in development. Come back later!
                        </p>
                    </div>
                </div>
            </div>
        </>
    )
}

export default FeaturePlaceholder
