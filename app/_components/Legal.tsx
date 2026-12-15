import Link from "next/link";
import type { ReactNode } from "react";
import { HAS_OPERATOR, LEGAL_PATHS, OPERATOR } from "@/lib/operator";
import { ONLINE } from "@/lib/supabase";

const LINK = "text-ink underline underline-offset-2 hover:no-underline";

/** Running text of a legal page: a column narrow enough to read. */
export function Prose({ children }: { children: ReactNode }) {
  return <div className="max-w-2xl space-y-3 text-sm leading-relaxed">{children}</div>;
}

/** A list inside such text. */
export function Points({ children }: { children: ReactNode }) {
  return <ul className="list-disc space-y-1 pl-5">{children}</ul>;
}

/** The operator's email address, to click. */
export function Mail() {
  return (
    <a href={`mailto:${OPERATOR.email}`} className={LINK}>
      {OPERATOR.email}
    </a>
  );
}

/** Who runs the site and where they can be written to, as on an envelope. */
export function Operator() {
  return (
    <address className="not-italic">
      {OPERATOR.name}
      {OPERATOR.address.map((line) => (
        <span key={line} className="block">
          {line}
        </span>
      ))}
    </address>
  );
}

/** When a legal page was last changed, under its text. */
export function AsOf({ date }: { date: string }) {
  return <p className="mt-8 border-t border-line pt-3 text-sm text-muted">As of {date}.</p>;
}

/**
 * The links to the legal pages, for the foot of a page. Nothing on a copy of
 * the site that does not say who runs it, which has no such pages. The terms
 * are about accounts, so they are only there where accounts are.
 */
export function LegalLinks() {
  if (!HAS_OPERATOR) return null;
  return (
    <>
      <Link href={LEGAL_PATHS.privacy} className={LINK}>
        Privacy
      </Link>
      {ONLINE && (
        <>
          {" · "}
          <Link href={LEGAL_PATHS.terms} className={LINK}>
            Terms
          </Link>
        </>
      )}
      {" · "}
      <Link href={LEGAL_PATHS.notice} className={LINK}>
        Legal notice
      </Link>
    </>
  );
}
