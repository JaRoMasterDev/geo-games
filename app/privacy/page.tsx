import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DATABASE_PLACE, HAS_OPERATOR, LEGAL_PATHS, ON_VERCEL } from "@/lib/operator";
import { SITE_NAME, pageMetadata } from "@/lib/site";
import { ONLINE } from "@/lib/supabase";
import { AsOf, Mail, Operator, Points, Prose } from "../_components/Legal";
import { Sheet, SheetSection } from "../_components/Sheet";

export const metadata: Metadata = pageMetadata({
  path: LEGAL_PATHS.privacy,
  title: "Privacy notice",
  description: `What ${SITE_NAME} learns about you, what it keeps and for how long, who else is involved, and your rights.`,
});

const LINK = "underline underline-offset-2 hover:no-underline";

/**
 * The privacy notice (Articles 13 and 14 GDPR). It says what this copy of
 * the site does and no more: the parts on Vercel are there when the site is
 * built on Vercel, and the parts on accounts when it has accounts.
 *
 * Whoever changes what the site stores or whom it talks to changes this page
 * with it: lib/best.ts and the other things kept in the browser, lib/account.ts
 * and lib/rounds.ts, supabase/migrations, app/layout.tsx for the counting of
 * page views.
 */
export default function PrivacyPage() {
  // A copy of the site that does not say who runs it has no legal pages.
  if (!HAS_OPERATOR) notFound();
  return (
    <Sheet title="Privacy notice">
      <SheetSection title="In short">
        <Prose>
          <Points>
            <li>
              You can play without an account. Your best results and settings then stay in your
              browser and are never sent anywhere.
            </li>
            <li>The site sets no cookies, shows no advertising and sells nothing to anybody.</li>
            {ON_VERCEL && (
              <li>Page views are counted without cookies and without following you around.</li>
            )}
            {ONLINE && (
              <li>
                If you sign in with Google, the rounds you finish are kept for you, and your
                best rounds appear on the leaderboards under the username you choose. You can
                delete the account, and everything kept for it, at any time.
              </li>
            )}
          </Points>
        </Prose>
      </SheetSection>

      <SheetSection title="Who is responsible" note="The controller, in the words of the GDPR.">
        <Prose>
          <Operator />
          <p>
            Email: <Mail />
          </p>
          <p>
            Write there with any question about your data, or to use one of the rights listed
            further down. There is no data protection officer, as none is required.
          </p>
        </Prose>
      </SheetSection>

      <SheetSection title="Visiting the site">
        <Prose>
          <p>
            To send you a page, the server has to know where to send it. With every request your
            browser passes on your IP address, the address of the page asked for, the page you
            came from if there is one, the time, and the kind of browser and device you use.
          </p>
          {ON_VERCEL ? (
            <>
              <p>
                The site is served by Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723,
                USA, which handles this data on the operator’s behalf, on servers around the
                world including the USA. Vercel keeps logs of requests for a short time, to keep
                the site running and to fend off attacks. The operator can look at them for
                between an hour and a few days, depending on the plan the site is on, and keeps
                no other record of your visit.
              </p>
              <p>
                Vercel is certified under the EU–U.S. Data Privacy Framework, for which the
                European Commission has found the protection of data to be adequate, and its
                data processing agreement with the operator includes the European Union’s
                standard contractual clauses.
              </p>
            </>
          ) : (
            <p>
              The company that hosts the site handles this data on the operator’s behalf and
              keeps logs of requests for a short time, to keep the site running and to fend off
              attacks.
            </p>
          )}
          <p>
            The legal basis is Article 6(1)(f) GDPR: the interest in delivering the site you asked
            for, and in keeping it safe.
          </p>
          <p>
            The typeface, the maps, the flags and everything else on a page come from the site
            itself.{" "}
            {ONLINE
              ? "Your browser gets in touch with other companies only for the leaderboards and for an account, as described below."
              : "Nothing is loaded from other companies’ servers."}
          </p>
        </Prose>
      </SheetSection>

      {ON_VERCEL && (
        <SheetSection title="Counting page views">
          <Prose>
            <p>
              To see which games and maps are used, the site counts page views with Vercel Web
              Analytics, a service of Vercel Inc. (address above). For each page view it records
              the time, the address of the page, the page you came from, the country, region and
              city your IP address points to, and your browser, operating system and kind of
              device.
            </p>
            <p>
              It sets no cookies and stores nothing in your browser. To tell one visitor’s page
              views from another’s it works out a code from your request, which is thrown away
              after 24 hours; according to Vercel, what is recorded is not tied to a person or to
              an IP address. You are not recognised from one day to the next or on other sites.
              The operator can look back over the counts for between a month and two years,
              depending on the plan the site is on; Vercel may keep them longer.
            </p>
            <p>
              The legal basis is Article 6(1)(f) GDPR: the interest in knowing how the site is
              used, in a way that does not single anybody out. You can object at any time (see
              “Your rights”); blocking the address <code>/_vercel/insights</code> in your browser
              stops the counting for you.
            </p>
          </Prose>
        </SheetSection>
      )}

      <SheetSection title="What stays in your browser">
        <Prose>
          <p>
            The site keeps a few things in your browser’s local storage. They are there for the
            games to work as you set them up and are not read by anybody else:
          </p>
          <Points>
            <li>your best result on each map in each game,</li>
            <li>
              your settings: how questions name a country, the training setting, and easy mode
              in the games that have one,
            </li>
            {ONLINE && (
              <li>
                if you sign in: what keeps you signed in, until you sign out, and the username
                you chose, so that other open tabs learn of it.
              </li>
            )}
          </Points>
          <p>
            Best results and settings never leave your browser. You can remove all of it at any
            time by clearing the site’s data in your browser’s settings.
          </p>
          <p>
            No consent is asked for this, because the storage is strictly necessary for what you
            asked the site to do (§ 25(2) no. 2 TDDDG).
          </p>
        </Prose>
      </SheetSection>

      {ONLINE && (
        <>
          <SheetSection title="Looking at the leaderboards">
            <Prose>
              <p>
                The leaderboards and the account page fetch what they show from a database, which
                your browser asks directly. The company that runs it for the operator, Supabase
                (see “An account”), then gets the same data about your request as the site’s own
                server does: your IP address, the time, and your kind of browser. It keeps logs
                of requests for a short time. Nothing is asked of the database on any other
                page, unless you are signed in.
              </p>
              <p>
                The legal basis is Article 6(1)(f) GDPR: the interest in showing you the
                leaderboard you asked for.
              </p>
            </Prose>
          </SheetSection>

          <SheetSection title="An account" note="Only if you sign in. Nobody has to.">
            <Prose>
              <p>
                <strong className="font-semibold">Signing in with Google.</strong> You sign in
                with your Google account, at Google (Google Ireland Limited, Gordon House, Barrow
                Street, Dublin 4, Ireland). Google learns that you sign in to this site and
                handles that under its own{" "}
                <a href="https://policies.google.com/privacy" className={LINK}>
                  privacy policy
                </a>
                . It passes on to the site: its id for your account, your email address, your
                name and the address of your profile picture. The site never learns your
                password.
              </p>
              <p>
                <strong className="font-semibold">What is kept.</strong>
              </p>
              <Points>
                <li>
                  What Google passed on, and when the account was made and last used. The site
                  uses it to recognise you when you sign in again. It shows none of it to
                  anybody, and sends you no email.
                </li>
                <li>
                  For each time you sign in, until you sign out or the sign-in runs out: when it
                  happened, and the IP address and kind of browser it came from.
                </li>
                <li>The username you choose.</li>
                <li>
                  Every round of a whole map and every training round you finish while signed
                  in: the game, the map, when you played, how long it took, and how each country
                  went. Practice rounds are not kept.
                </li>
              </Points>
              <p>
                <strong className="font-semibold">What others see.</strong> The leaderboards are
                public. They show your username next to your best round of each game on each
                map: how many countries you got on the first try, the time it took, and the day
                you played. Your history and stats are shown to you alone.
              </p>
              <p>
                <strong className="font-semibold">Legal basis.</strong> Article 6(1)(b) GDPR: all
                of this is what an account is, as the{" "}
                <Link href={LEGAL_PATHS.terms} className={LINK}>
                  terms of use
                </Link>{" "}
                describe it. Nothing obliges you to make one, and the games are the same without.
              </p>
              <p>
                <strong className="font-semibold">Where it is kept.</strong> Accounts and rounds
                are in a database run for the operator by Supabase Pte. Ltd., 65 Chulia Street
                #38-02/03, OCBC Centre, Singapore 049513, on servers of Amazon Web Services
                {DATABASE_PLACE ? ` in ${DATABASE_PLACE}` : ""}. Supabase and the companies it
                uses, most of them in the USA, can reach the data where that is needed to run or
                support the service. For this the operator’s data processing agreement with
                Supabase includes the European Union’s standard contractual clauses, which you
                can ask the operator for a copy of.
              </p>
              <p>
                <strong className="font-semibold">How long.</strong> Until you delete your
                account, which you can do at any time on the{" "}
                <Link href="/account" className={LINK}>
                  account page
                </Link>
                . That removes what Google passed on, your username and all your rounds at once,
                and takes you off the leaderboards. Where the database is backed up, a backup
                made before then still holds them until it is overwritten, which takes days or
                weeks.
              </p>
            </Prose>
          </SheetSection>

          <SheetSection title="Fair leaderboards">
            <Prose>
              <p>
                A player whose results were made up, or who broke the terms of use in another
                way, can be taken off the leaderboards. So that this cannot be undone by deleting
                the account and making a new one, the site keeps a fingerprint (a hash) of
                Google’s id for the account for as long as the player is off the leaderboards,
                also after the account is deleted. Nothing about the Google account can be read
                back from it. A new account made with the same Google account is recognised by it
                and stays off the leaderboards.
              </p>
              <p>
                The legal basis is Article 6(1)(f) GDPR: the interest of everybody who plays in
                leaderboards that mean something. You can object to this (see “Your rights”), and
                if you think you were taken off by mistake, write to <Mail />.
              </p>
            </Prose>
          </SheetSection>
        </>
      )}

      <SheetSection title="Writing to the operator">
        <Prose>
          <p>
            If you write an email, your address and what you write are used to answer you, and
            kept for as long as the matter takes and the law requires. The legal basis is Article
            6(1)(f) GDPR, the interest in answering you
            {ONLINE ? ", or Article 6(1)(b) where it is about your account" : ""}.
          </p>
        </Prose>
      </SheetSection>

      <SheetSection title="Your rights">
        <Prose>
          <p>Under the GDPR you can at any time</p>
          <Points>
            <li>ask what is stored about you, and get a copy of it (Article 15),</li>
            <li>have wrong data put right (Article 16),</li>
            <li>have your data deleted (Article 17) or its use restricted (Article 18),</li>
            <li>
              get the data you provided in a form a computer can read, to keep or to take
              elsewhere (Article 20),
            </li>
            <li>
              <strong className="font-semibold">
                object to any use of your data that rests on Article 6(1)(f), for reasons that
                arise from your particular situation (Article 21).
              </strong>
            </li>
          </Points>
          {ONLINE && (
            <p>
              Much of this you can do yourself: the{" "}
              <Link href="/account" className={LINK}>
                account page
              </Link>{" "}
              shows what is kept about your rounds, lets you change your username and deletes the
              account.
            </p>
          )}
          <p>
            For anything else, an email to <Mail /> is enough. It costs nothing, and you will
            have an answer within a month.
          </p>
          <p>
            You can also complain to a data protection authority (Article 77), for instance the
            one where you live or the one responsible for the operator’s place of residence.
          </p>
          <p>
            Nothing here is decided about you by a machine alone, and no profile of you is
            made.
          </p>
        </Prose>
      </SheetSection>

      <SheetSection title="Changes">
        <Prose>
          <p>
            When the site changes what it does with data, this notice changes with it. The date
            below says when it last did.
          </p>
        </Prose>
        <AsOf date="15 December 2026" />
      </SheetSection>
    </Sheet>
  );
}
