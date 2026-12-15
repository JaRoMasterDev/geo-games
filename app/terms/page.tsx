import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { HAS_OPERATOR, LEGAL_PATHS, OPERATOR } from "@/lib/operator";
import { SITE_NAME, SOURCE_URL, pageMetadata } from "@/lib/site";
import { ONLINE } from "@/lib/supabase";
import { AsOf, Mail, Points, Prose } from "../_components/Legal";
import { Sheet, SheetSection } from "../_components/Sheet";

export const metadata: Metadata = pageMetadata({
  path: LEGAL_PATHS.terms,
  title: "Terms of use",
  description: `The rules for accounts, usernames and leaderboards on ${SITE_NAME}.`,
});

const LINK = "underline underline-offset-2 hover:no-underline";

/** What holds between the site and somebody who makes an account on it. */
export default function TermsPage() {
  // The terms are about accounts. A copy of the site without them, or one
  // that does not say who runs it, has none.
  if (!HAS_OPERATOR || !ONLINE) notFound();
  return (
    <Sheet title="Terms of use">
      <SheetSection title="What this is">
        <Prose>
          <p>
            {SITE_NAME} is a free site for learning the countries of the world, run by{" "}
            {OPERATOR.name} as a private project (see the{" "}
            <Link href={LEGAL_PATHS.notice} className={LINK}>
              legal notice
            </Link>
            ). Playing needs no account and is not subject to these terms.
          </p>
          <p>
            They apply when you sign in. An account keeps the rounds you finish, shows you your
            history and stats, and puts your best rounds on the leaderboards under a username you
            choose. It costs nothing.
          </p>
        </Prose>
      </SheetSection>

      <SheetSection title="Your account">
        <Prose>
          <Points>
            <li>
              You sign in with a Google account. You need to be at least 16 years old, or have the
              permission of a parent or guardian.
            </li>
            <li>One account for one person. An account is not to be shared or handed on.</li>
            <li>
              You can delete your account at any time on the{" "}
              <Link href="/account" className={LINK}>
                account page
              </Link>
              . What happens to your data then is in the{" "}
              <Link href={LEGAL_PATHS.privacy} className={LINK}>
                privacy notice
              </Link>
              .
            </li>
          </Points>
        </Prose>
      </SheetSection>

      <SheetSection title="Usernames" note="Everybody can see yours on the leaderboards.">
        <Prose>
          <p>A username must not</p>
          <Points>
            <li>insult, threaten or demean anybody, or be obscene,</li>
            <li>pass you off as somebody else, or as the site itself,</li>
            <li>give away personal details of other people,</li>
            <li>advertise anything, or break the law in any other way.</li>
          </Points>
          <p>
            A username that does may be changed or removed without notice. Think twice before
            using your real name: a username is public.
          </p>
        </Prose>
      </SheetSection>

      <SheetSection title="Fair play">
        <Prose>
          <p>
            The leaderboards are for rounds you played yourself, in the games as the site offers
            them. Results that were made up, changed on their way to the site, or played by a
            program are not allowed, and neither is anything that strains the site, such as
            saving rounds in bulk.
          </p>
          <p>
            Whoever breaks these rules may be taken off the leaderboards, lose rounds that were
            not played fairly, or have the account closed. Being taken off the leaderboards
            outlasts deleting the account and making a new one with the same Google account. If
            you think this happened to you by mistake, write to <Mail />.
          </p>
        </Prose>
      </SheetSection>

      <SheetSection title="No promises">
        <Prose>
          <p>
            The site is a hobby and comes as it is. It may be changed, be out of reach for a
            while, or be closed, and so may accounts, histories and leaderboards. If the site is
            to be closed for good, that is announced on it in good time where that is possible.
          </p>
          <p>
            For damage caused by intent or gross negligence, for injury to life, body or health,
            and wherever the law does not allow liability to be limited, the operator is liable
            without limit. For slight negligence the operator is liable only where a duty was
            broken that is essential to the service, and then only for damage that was to be
            expected. Beyond that there is no liability for a service given for free.
          </p>
        </Prose>
      </SheetSection>

      <SheetSection title="The small print">
        <Prose>
          <p>
            The site’s software is free software under the GNU Affero General Public License,
            version 3; its{" "}
            <a href={SOURCE_URL} className={LINK}>
              source code is on GitHub
            </a>
            . These terms give no rights to it beyond that licence.
          </p>
          <p>
            If these terms change in a way that matters to you, the change is announced on the
            site before it applies. If you do not agree with it, you can delete your account.
          </p>
          <p>
            German law applies. If you are a consumer living in another country of the European
            Union, you keep the protection of the law of that country that cannot be contracted
            out of.
          </p>
        </Prose>
        <AsOf date="15 December 2026" />
      </SheetSection>
    </Sheet>
  );
}
