import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, List, Section } from "@/components/legal/legal-page";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: "Terms of use" };

export default function TermsPage() {
  return (
    <LegalPage title="Terms of use">
      <Section title="Agreeing">
        <p>
          By making an account or using CS Learn, its website or its apps, you agree to these terms and the{" "}
          <Link className="underline" href="/privacy">privacy policy</Link>. You must be at least {LEGAL.minimumAge}.
        </p>
      </Section>
      <Section title="Your account">
        <p>Give your real name and an email address that is yours. Keep your sign-in codes to yourself. You are responsible for what is done with your account.</p>
      </Section>
      <Section title="Academies">
        <p>
          Each academy is run by its owner, not by {LEGAL.operator}. The owner decides what is taught, who may join, what it costs
          and what certificates mean, and is responsible for the academy&apos;s content and for following the law. A CS Learn
          certificate records that you finished a course. It is not an accredited qualification unless the academy says so and can
          show it.
        </p>
      </Section>
      <Section title="Paying">
        <p>
          You pay an academy directly, for example by mobile money. The academy confirms the payment and opens the course.{" "}
          {LEGAL.operator} does not receive or hold that money. Ask the academy about refunds; your rights under Zambian consumer law
          stay as they are.
        </p>
      </Section>
      <Section title="What you post">
        <p>
          What you write and upload stays yours. You let us and your academy store and show it as needed to run the service. Only
          post what you have the right to share.
        </p>
        <p>There is no tolerance for abuse. Don&apos;t post or do any of these:</p>
        <List
          items={[
            "Harassment, threats, hate speech or bullying.",
            "Sexual content, or anything that exploits or endangers a child.",
            "Violence, self-harm encouragement or illegal goods and activity.",
            "Spam, scams, or pretending to be someone else.",
            "Other people's private information, or work that isn't yours to share.",
            "Attempts to break into, overload or copy the service.",
          ]}
        />
        <p>
          You can report a message and block a person in the apps. The academy&apos;s staff review reports. We and the academy can
          remove content, and suspend or close an account that breaks these rules. Report anything urgent to us by email.
        </p>
      </Section>
      <Section title="The AI tutor">
        <p>
          The tutor and other AI features can be wrong. Check anything important. Don&apos;t rely on them for medical, legal or money
          decisions, and don&apos;t tell them things you want kept secret.
        </p>
      </Section>
      <Section title="The service">
        <p>
          We work to keep CS Learn available but can&apos;t promise it always will be, and we may change or remove features. As far
          as the law allows, we aren&apos;t responsible for indirect losses, or for what academies or other people do or post.
        </p>
      </Section>
      <Section title="Ending">
        <p>
          You can stop at any time and <Link className="underline" href="/account-deletion">ask us to delete your account</Link>. We
          can end access for breaking these terms.
        </p>
      </Section>
      <Section title="Law">
        <p>These terms follow the law of Zambia. We will tell you when they change in a way that matters.</p>
      </Section>
    </LegalPage>
  );
}
