import type { Metadata } from "next";
import { currentUser } from "@clerk/nextjs/server";
import Layout from "@/components/layout/Layout";
import { LiveClassShowcase } from "@/components/live/LiveClassShowcase";

const TITLE = "Live Classroom Studio — 10-Minute Free Test Session";
const DESCRIPTION =
  "Test CreativeSites Learn's built-in HD live classrooms for up to 10 minutes right in your browser. Screen sharing, classroom chat, whiteboard, and cohort timetables for academies, tutors, and corporate training teams.";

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

export const dynamic = "force-dynamic";

export default async function LiveClassPage({
  searchParams,
}: {
  searchParams: Promise<{ room?: string }>;
}) {
  const params = await searchParams;
  const rawRoom = typeof params?.room === "string" ? params.room.trim() : "";
  const validRoom = /^cslearn-demo-[a-z0-9]{6,16}$/i.test(rawRoom) ? rawRoom.toLowerCase() : "";

  let initialName = "";
  try {
    const user = await currentUser();
    if (user) {
      initialName = `${user.firstName || ""} ${user.lastName || ""}`.trim() || user.username || "";
    }
  } catch {
    initialName = "";
  }

  return (
    <Layout headerStyle={2} footerStyle={1} breadcrumbTitle="">
      <LiveClassShowcase initialName={initialName} initialRoom={validRoom} />
    </Layout>
  );
}
