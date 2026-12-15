import Link from "next/link";
import type { ReactNode } from "react";
import AccountLine from "./AccountLine";
import { LegalLinks } from "./Legal";

/**
 * A page that is not a game and not the map list: the way back, the account
 * line, and a headline set like the one on the front page.
 */
export function Sheet({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-[1320px] flex-1 px-4 pb-16 sm:px-8">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6">
        <p className="pt-4 text-sm">
          <Link href="/" className="underline underline-offset-2 hover:no-underline">
            <span aria-hidden="true">← </span>All maps
          </Link>
        </p>
        <AccountLine />
      </div>
      <h1 className="py-8 font-stretch-extra-condensed text-6xl font-black leading-[0.85] sm:py-12 sm:text-8xl">
        {title}
      </h1>
      {children}
      <footer className="border-t-2 border-ink pt-4 text-sm text-muted empty:hidden">
        <LegalLinks />
      </footer>
    </main>
  );
}

/**
 * One part of such a page, ruled off like a group of maps on the front page:
 * its heading in the margin on a wide screen, above on a narrow one.
 */
export function SheetSection({
  title,
  note,
  children,
}: {
  title: string;
  note?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="grid border-t-2 border-ink lg:grid-cols-[15rem_1fr]">
      <div className="py-4 lg:pr-6">
        <h2 className="font-stretch-condensed text-3xl font-extrabold leading-none">{title}</h2>
        {note && <p className="mt-1.5 text-sm text-muted">{note}</p>}
      </div>
      <div className="min-w-0 pb-10 lg:pt-4">{children}</div>
    </section>
  );
}
