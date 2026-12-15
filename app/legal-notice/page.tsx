import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HAS_OPERATOR, LEGAL_PATHS, OPERATOR } from "@/lib/operator";
import { SITE_NAME, SOURCE_URL, pageMetadata } from "@/lib/site";
import { AsOf, Mail, Operator, Prose } from "../_components/Legal";
import { Sheet, SheetSection } from "../_components/Sheet";

export const metadata: Metadata = {
  ...pageMetadata({
    path: LEGAL_PATHS.notice,
    title: "Legal notice",
    description: `Who runs ${SITE_NAME} and how to reach them.`,
  }),
  // A postal address is here for visitors of the site, not for search engines.
  robots: { index: false },
};

const LINK = "underline underline-offset-2 hover:no-underline";

/** The provider identification German law asks of a website (§ 5 DDG), known there as the Impressum. */
export default function LegalNoticePage() {
  // A copy of the site that does not say who runs it has no legal pages.
  if (!HAS_OPERATOR) notFound();
  return (
    <Sheet title="Legal notice">
      <SheetSection title="Who runs this site" note="Information according to § 5 DDG (Impressum).">
        <Prose>
          <Operator />
          <p>
            Email: <Mail />
            {OPERATOR.phone && (
              <>
                <br />
                Telephone: {OPERATOR.phone}
              </>
            )}
          </p>
          <p>
            {SITE_NAME} is a private project without advertising and without anything for sale.
            The same person is responsible for its content.
          </p>
        </Prose>
      </SheetSection>

      <SheetSection title="Content and links">
        <Prose>
          <p>
            The games are made with care, but nobody promises that every border, name or flag is
            right or up to date. Which countries and borders are shown is explained in the
            project’s README; it is not a statement on any territorial dispute.
          </p>
          <p>
            Where the site links to other sites, those are run by others, who alone answer for
            what is on them. They were looked at when the link was made and showed nothing
            unlawful. A link that turns out to lead to something unlawful is taken out as soon as
            that is known.
          </p>
        </Prose>
      </SheetSection>

      <SheetSection title="Copyright">
        <Prose>
          <p>
            The site’s software is free software under the GNU Affero General Public License,
            version 3. Its{" "}
            <a href={SOURCE_URL} className={LINK}>
              source code is on GitHub
            </a>
            , with the credits for the map data, flags, colours and typeface it uses.
          </p>
        </Prose>
        <AsOf date="15 December 2026" />
      </SheetSection>
    </Sheet>
  );
}
