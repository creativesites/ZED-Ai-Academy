import type { Metadata } from "next";
import { LegalPage, List, Section } from "@/components/legal/legal-page";
import { BRAND } from "@/lib/brand";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: "Delete your account" };

// The stores ask for an address where someone without the app can ask for deletion.
export default function AccountDeletionPage() {
  return (
    <LegalPage title="Delete your CS Learn account">
      <Section title="In the apps">
        <p>
          In CS Learn, open <strong>You</strong>. In CS Learn Academy, open <strong>Academy</strong>. Then choose{" "}
          <strong>Delete my account</strong>.
        </p>
      </Section>
      <Section title="By email">
        <p>
          Without the app, email{" "}
          <a className="underline" href={`mailto:${BRAND.supportEmail}?subject=Delete%20my%20account`}>{BRAND.supportEmail}</a>{" "}
          from the address on your account, with the subject &ldquo;Delete my account&rdquo;.
        </p>
      </Section>
      <Section title="What happens">
        <p>Within {LEGAL.deletionDays} days we delete:</p>
        <List
          items={[
            "your sign-in, name, email and picture,",
            "your progress, quiz answers, homework, files and certificates,",
            "your messages and your practice with the tutor.",
          ]}
        />
        <p>
          We may keep records the law requires, such as records of payments. If you own an academy, write to us first, so its
          students aren&apos;t cut off without warning.
        </p>
      </Section>
    </LegalPage>
  );
}
