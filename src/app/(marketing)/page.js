import Layout from "@/components/layout/Layout"
import Banner from "@/components/sections/home2/Banner"
import AcademiesSection from "@/components/sections/home2/AcademiesSection"
import FeaturedCourses from "@/components/marketing/featured-courses"
import ForOwners from "@/components/marketing/home/for-owners"
import ForCompanies from "@/components/marketing/home/for-companies"
import HowItWorks from "@/components/marketing/home/how-it-works"
import PlatformTestimonials from "@/components/marketing/home/platform-testimonials"
import HomeFaq from "@/components/marketing/home/home-faq"
import FinalCta from "@/components/marketing/home/final-cta"

// Homepage structure: docs/LAUNCH_PLAN.md §3. Lead with academy owners + companies;
// featured courses are proof of quality. Only real data (no invented stats/testimonials).
export default function Home() {
    return (
        <Layout headerStyle={2} footerStyle={1}>
            <Banner />
            <FeaturedCourses />
            <ForOwners />
            <ForCompanies />
            <HowItWorks />
            <AcademiesSection />
            <PlatformTestimonials />
            <HomeFaq />
            <FinalCta />
        </Layout>
    )
}
