import type { Metadata } from "next";
import { auth } from "@clerk/nextjs/server";
import Layout from "@/components/layout/Layout";
import { AiTutorShowcase } from "@/components/tutor/showcase/AiTutorShowcase";

const TITLE = "AI Tutor — Multi-Subject Interactive Teaching Studio";
const DESCRIPTION =
  "Try CreativeSites Learn's general AI Tutor across AI prompting, software debugging, business pitches, mathematics, healthcare training, and Mandarin coaching — with an interactive Teaching Board, voice & text modes, and instant feedback reports.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    type: "website",
    siteName: "CreativeSites Learn",
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
  },
};

// Public showcase page. Watching scripted demos needs no account; interactive live sessions use
// the signed-in state checked here.
export default async function AiTutorPage() {
  const { userId } = await auth();

  return (
    <Layout headerStyle={2} footerStyle={1} breadcrumbTitle="">
      <AiTutorShowcase signedIn={Boolean(userId)} />
    </Layout>
  );
}
