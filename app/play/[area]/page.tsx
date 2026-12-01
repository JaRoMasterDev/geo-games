import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AREAS, AREA_BY_SLUG, countriesOf } from "@/lib/countries";
import Game from "./Game";

export function generateStaticParams() {
  return AREAS.map((area) => ({ area: area.slug }));
}

export async function generateMetadata({ params }: PageProps<"/play/[area]">): Promise<Metadata> {
  const { area: slug } = await params;
  const area = AREA_BY_SLUG.get(slug);
  if (!area) return {};
  return {
    title: area.name,
    description: `${area.name}: find all ${countriesOf(area).length} countries on the map.`,
  };
}

export default function PlayPage({ params }: PageProps<"/play/[area]">) {
  // The area comes from the URL, so it resolves inside Suspense. That keeps
  // navigations from the area list instant: the frame below shows right away.
  return (
    <Suspense fallback={<GameFrame />}>
      {params.then(({ area }) => (
        <AreaGame slug={area} />
      ))}
    </Suspense>
  );
}

function AreaGame({ slug }: { slug: string }) {
  const area = AREA_BY_SLUG.get(slug);
  if (!area) notFound();
  return <Game key={area.slug} slug={area.slug} />;
}

/** Empty outline of the game screen, shown while the area resolves. */
function GameFrame() {
  return (
    <div className="flex h-dvh flex-col overflow-hidden" aria-busy="true">
      <div className="h-11 shrink-0 border-b border-ink" />
      <div className="h-[104px] shrink-0 border-b border-ink sm:h-[112px]" />
      <div className="grid min-h-0 flex-1 place-items-center bg-sea text-sm text-muted">
        Loading the map
      </div>
    </div>
  );
}
