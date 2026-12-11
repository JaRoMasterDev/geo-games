import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AREAS, AREA_BY_SLUG, countriesOf } from "@/lib/countries";
import { GAME_BY_ID } from "@/lib/games";
import { mapShareImage, pageMetadata } from "@/lib/site";
import GameFrame from "../../_components/GameFrame";
import NamePictureGame from "../../_components/NamePictureGame";
import TrainingRounds from "../../_components/TrainingRounds";

export function generateStaticParams() {
  return AREAS.map((area) => ({ area: area.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/name-shape/[area]">): Promise<Metadata> {
  const { area: slug } = await params;
  const area = AREA_BY_SLUG.get(slug);
  if (!area) return {};
  const game = GAME_BY_ID.shapename;
  const count = countriesOf(area).length;
  return pageMetadata({
    path: `${game.playPath}/${area.slug}`,
    title: game.mapTitle(area.name, count),
    description: game.mapDescription(area.name, count),
    image: mapShareImage(game, area),
  });
}

export default function NameShapePage({ params }: PageProps<"/name-shape/[area]">) {
  // The area comes from the URL, so it resolves inside Suspense. That keeps
  // navigations from the map list instant: the frame shows right away.
  return (
    <Suspense fallback={<GameFrame label="Loading the shapes" />}>
      {params.then(({ area }) => (
        <AreaGame slug={area} />
      ))}
    </Suspense>
  );
}

function AreaGame({ slug }: { slug: string }) {
  const area = AREA_BY_SLUG.get(slug);
  if (!area) notFound();
  return (
    <TrainingRounds key={area.slug} size={countriesOf(area).length}>
      <NamePictureGame slug={area.slug} kind="shapes" />
    </TrainingRounds>
  );
}
