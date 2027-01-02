import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import Layout from "@/components/layout/Layout";
import { BRAND } from "@/lib/brand";
import { LEGAL, legalPublished, legalVisible } from "@/lib/legal";

export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  if (!legalVisible()) notFound();
  return (
    <Layout headerStyle={2} footerStyle={1} breadcrumbTitle="">
      <article className="mx-auto max-w-2xl px-4 py-12 text-base leading-7 text-ink sm:py-20">
        <h1 className="text-3xl font-bold leading-tight text-ink sm:text-4xl">{title}</h1>
        <p className="mt-3 text-sm">
          {legalPublished() ? `${BRAND.fullName}. In effect from ${LEGAL.effective}.` : "Draft. Not yet in effect."}
        </p>
        {children}
        <Section title="Contact">
          <p>
            {LEGAL.operator}, {LEGAL.place}. Email{" "}
            <a className="underline" href={`mailto:${BRAND.supportEmail}`}>{BRAND.supportEmail}</a>.
          </p>
        </Section>
      </article>
    </Layout>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-10 flex flex-col gap-3">
      <h2 className="text-xl font-bold leading-snug text-ink">{title}</h2>
      {children}
    </section>
  );
}

export function List({ items }: { items: ReactNode[] }) {
  return (
    <ul className="flex list-disc flex-col gap-2 !pl-5">
      {items.map((item, i) => (
        <li key={i} className="list-disc">{item}</li>
      ))}
    </ul>
  );
}
