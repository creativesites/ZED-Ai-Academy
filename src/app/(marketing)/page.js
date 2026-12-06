import Layout from "@/components/layout/Layout";
import About from "@/components/sections/home2/About";
import WhyChooseUs from "@/components/sections/home2/WhyChooseUs";
import Banner from "@/components/sections/home2/Banner";
import AcademiesSection from "@/components/sections/home2/AcademiesSection";
import PublicCoursesSection from "@/components/sections/home2/PublicCoursesSection";
import Cta from "@/components/sections/home2/Cta";
import Process from "@/components/sections/home2/Process";
import LearningExperience from "@/components/sections/home2/LearningExperience";
import PlatformReviewsSection from "@/components/sections/home2/PlatformReviewsSection";
import Faq from "@/components/sections/home1/Faq";

export const dynamic = "force-dynamic";

export default function Home() {
  return (
    <Layout headerStyle={2} footerStyle={1}>
      <Banner />
      <AcademiesSection />
      <PublicCoursesSection />
      <About />
      <LearningExperience />
      <Cta />
      <PlatformReviewsSection />
      <Faq />
      <WhyChooseUs />
      <Process />
    </Layout>
  );
}
