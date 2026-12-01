import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AREAS, AREA_BY_SLUG, countriesOf } from "@/lib/countries";
import GameFrame from "../../_components/GameFrame";
import NameItGame from "./NameItGame";

export function generateStaticParams() {
  return AREAS.map((area) => ({ area: area.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/name-it/[area]">): Promise<Metadata> {
  const { area: slug } = await params;
  const area = AREA_BY_SLUG.get(slug);
  if (!area) return {};
  return {
    title: `${area.name}: name it`,
    description: `${area.name}: one of its ${countriesOf(area).length} countries is marked on the map at a time. Type its name.`,
  };
}

export default function NameItPage({ params }: PageProps<"/name-it/[area]">) {
  // The area comes from the URL, so it resolves inside Suspense. That keeps
  // navigations from the map list instant: the frame shows right away.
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
  return <NameItGame key={area.slug} slug={area.slug} />;
}
