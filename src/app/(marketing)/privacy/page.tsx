import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, List, Section } from "@/components/legal/legal-page";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: "Privacy policy" };

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy policy">
      <Section title="Who this covers">
        <p>
          This covers the CS Learn website and the CS Learn and CS Learn Academy apps, run by {LEGAL.operator}. Academies on CS Learn
          are run by their own owners. When you join one, its owner and staff see the information described below, and they are
          responsible for how they use it.
        </p>
      </Section>
      <Section title="What we keep">
        <List
          items={[
            "Your name, email address and picture, and which academies you belong to.",
            "Your courses, progress, quiz answers, homework and the files or photos you send with it, and certificates.",
            "Messages and files you send in rooms and in classes, and what you report or who you block.",
            "Class attendance, votes, questions and raised hands.",
            "When you pay for a course: the phone number or reference you give, the amount and whether it was confirmed. We never ask for a mobile money PIN or a card number.",
            "When you practise with the AI tutor: what you type or say, as text, the pictures you send it, its replies and your report.",
            "Messages you send us through the contact form, and basic technical records such as errors and the times of requests.",
          ]}
        />
      </Section>
      <Section title="Microphone, camera and photos">
        <p>
          The apps and website use your microphone or camera only when you speak to the tutor, join a live class or take a photo to
          send, and your device asks you first. What you say to the tutor is sent to Google to be understood. We keep the words,
          not the recording. The CS Learn apps don&apos;t record live classes. A class held on the website may be recorded if whoever
          runs it turns recording on.
        </p>
      </Section>
      <Section title="Who can see it">
        <List
          items={[
            "Your academy's owner and staff see your name, email, courses, progress, homework, attendance and payments.",
            "Other members of a room or class see your name and what you post there.",
            "Academy staff can see tutor practice that is part of a lesson or assignment, practice you share with them, and practice flagged for review.",
          ]}
        />
      </Section>
      <Section title="Companies that help us run CS Learn">
        <p>They receive only what their job needs:</p>
        <List
          items={[
            "Clerk, for signing in.",
            "Supabase, which stores the database and files, and Vercel, which hosts the website and the apps' server.",
            "Google (Gemini), which runs the AI tutor and other AI features.",
            "LiveKit and Jitsi (8x8), which carry sound and video in live classes.",
            "EmailJS and Resend, which send email.",
            "YouTube, when a lesson contains a YouTube video. Google's own terms apply to it.",
          ]}
        />
        <p>These companies store and process data outside Zambia. We don&apos;t sell your information or use it for advertising.</p>
      </Section>
      <Section title="On your device">
        <p>
          The website uses cookies to keep you signed in and to remember the academy you last visited. The apps save courses, files
          and unsent work on your device so they work without a connection. Signing out removes them. Reminders are made by your
          phone itself.
        </p>
      </Section>
      <Section title="How long we keep it">
        <p>
          We keep your information while you have an account. When you ask us to delete it, we do so within {LEGAL.deletionDays}{" "}
          days, except records the law requires us to keep, such as records of payments. See{" "}
          <Link className="underline" href="/account-deletion">deleting your account</Link>.
        </p>
      </Section>
      <Section title="Your rights">
        <p>
          You can ask to see, correct or delete your information, or object to how it is used. Email us and we will answer. If you
          aren&apos;t satisfied, you can complain to Zambia&apos;s Data Protection Commissioner.
        </p>
      </Section>
      <Section title="Age">
        <p>CS Learn is for people aged {LEGAL.minimumAge} and over.</p>
      </Section>
      <Section title="Changes">
        <p>When this changes we will update this page and its date, and tell you in the app or by email if the change matters.</p>
      </Section>
    </LegalPage>
  );
}
