import {
  type ButtonRadius,
  type FontPairing,
  type FooterStyle,
  type HeaderStyle,
  type PuckPageData,
  type SiteFooterConfig,
  type SiteHeaderConfig,
  type SiteThemeConfig,
  type SurfaceMode,
  type TenantPageType,
} from "./types.ts";

export interface SiteTemplatePageBlueprint {
  slug: string;
  title: string;
  page_type: TenantPageType;
  show_in_nav: boolean;
  nav_order: number;
  seo_description: string;
  data: PuckPageData;
}

export interface SiteTemplateDefinition {
  id: string;
  name: string;
  category: string;
  description: string;
  layoutSummary: string;
  previewColors: [string, string, string];
  theme: SiteThemeConfig;
  headerStyle: HeaderStyle;
  showAnnouncement?: boolean;
  announcementTemplate?: (academyName: string) => string;
  footerStyle: FooterStyle;
  buildPages: (academyName: string) => SiteTemplatePageBlueprint[];
}

function makeBlock(type: string, id: string, props: Record<string, any>) {
  return { type, props: { ...props, id } };
}

function defaultCoursesPage(academyName: string, layout: "grid" | "list" = "grid"): SiteTemplatePageBlueprint {
  return {
    slug: "courses",
    title: "Courses",
    page_type: "courses",
    show_in_nav: true,
    nav_order: 1,
    seo_description: `Browse all published courses and programs at ${academyName}.`,
    data: {
      root: { props: { title: `Courses — ${academyName}` } },
      content: [
        makeBlock("PageHeader", "courses-header", {
          eyebrow: "Curriculum Catalog",
          title: `Courses at ${academyName}`,
          description:
            "Search and filter every self-paced course and instructor-led cohort available in our academy.",
          alignment: "left",
        }),
        makeBlock("CourseCatalog", "courses-catalog-live", {
          heading: "",
          subheading: "",
          layout,
          showSearch: "yes",
          showFilters: "yes",
          maxItems: 0,
          viewAllLabel: "",
        }),
        makeBlock("FAQAccordion", "courses-faq", {
          heading: "Enrollment Questions",
          subheading: "Everything you need to know before joining a course.",
          items: [
            {
              question: "When can I start learning?",
              answer: "Immediately after enrolling — all lessons, quizzes, and resources unlock right away.",
            },
            {
              question: "Will I get a certificate?",
              answer: "Yes, every completed course awards a verified digital certificate from our academy.",
            },
          ],
        }),
      ],
    },
  };
}

function defaultAboutPage(academyName: string, variant: "editorial" | "bootcamp" | "institutional" | "creator"): SiteTemplatePageBlueprint {
  const introMap = {
    editorial: {
      eyebrow: "About the Academy",
      title: `The Story Behind ${academyName}`,
      description: "An independent school built on craftsmanship, clarity, and practical mastery.",
    },
    bootcamp: {
      eyebrow: "Our Mission",
      title: `How ${academyName} Trains Modern Builders`,
      description: "Project-driven education engineered for speed, depth, and real career outcomes.",
    },
    institutional: {
      eyebrow: "Institution & Faculty",
      title: `Academic Excellence at ${academyName}`,
      description: "Dedicated to rigorous standards, mentorship, and measurable student achievement.",
    },
    creator: {
      eyebrow: "Meet Your Mentor",
      title: `Why I Built ${academyName}`,
      description: "Helping ambitious learners skip the fluff and master real-world skills faster.",
    },
  }[variant];

  return {
    slug: "about",
    title: "About",
    page_type: "about",
    show_in_nav: true,
    nav_order: 2,
    seo_description: `Learn about the mission, story, and instructors behind ${academyName}.`,
    data: {
      root: { props: { title: `About — ${academyName}` } },
      content: [
        makeBlock("PageHeader", "about-header", {
          ...introMap,
          alignment: variant === "institutional" ? "center" : "left",
        }),
        makeBlock("SplitSection", "about-story", {
          eyebrow: "Why We Exist",
          heading: "Practical Learning That Delivers Real Results",
          body: `${academyName} was created to bridge the gap between passive theory and real-world capability.\n\nEvery course combines structured lessons, guided exercises, and active instructor feedback so learners build confidence through action.`,
          bullets: [
            { text: "Curriculum designed by active industry practitioners" },
            { text: "Interactive classroom, assignments, and live feedback" },
            { text: "Community accountability and verified certification" },
          ],
          ctaLabel: "Explore Our Courses",
          ctaHref: "/courses",
          imageUrl: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?q=80&w=1400&auto=format&fit=crop",
          imageSide: variant === "editorial" ? "right" : "left",
        }),
        makeBlock("StatsBar", "about-stats", { mode: "live", items: [] }),
        makeBlock("FacultyGrid", "about-faculty", {
          eyebrow: "Instructors & Leadership",
          heading: "Meet the People Guiding Your Journey",
          members: [
            {
              name: "Lead Instructor",
              role: "Founder & Academic Director",
              bio: `Passionate educator and practitioner leading curriculum quality at ${academyName}.`,
              photoUrl: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=600&auto=format&fit=crop",
            },
            {
              name: "Senior Mentor",
              role: "Applied Learning Lead",
              bio: "Guides students through hands-on capstones, live workshops, and portfolio reviews.",
              photoUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=600&auto=format&fit=crop",
            },
            {
              name: "Student Success Coordinator",
              role: "Cohort & Community Lead",
              bio: "Supports every enrolled learner from day one through graduation.",
              photoUrl: "https://images.unsplash.com/photo-1580489944761-15a19d654956?q=80&w=600&auto=format&fit=crop",
            },
          ],
        }),
        makeBlock("CTABanner", "about-cta", {
          heading: `Ready to Learn With ${academyName}?`,
          subheading: "Explore our catalog or reach out to our admissions team with any questions.",
          buttonLabel: "Browse Courses",
          buttonHref: "/courses",
          secondaryLabel: "Contact Us",
          secondaryHref: "/contact",
        }),
      ],
    },
  };
}

function defaultContactPage(academyName: string): SiteTemplatePageBlueprint {
  return {
    slug: "contact",
    title: "Contact",
    page_type: "contact",
    show_in_nav: true,
    nav_order: 3,
    seo_description: `Contact ${academyName} for admissions, course details, or partnerships.`,
    data: {
      root: { props: { title: `Contact — ${academyName}` } },
      content: [
        makeBlock("PageHeader", "contact-header", {
          eyebrow: "Contact Us",
          title: `Talk to the ${academyName} Team`,
          description:
            "Have questions about a course, upcoming live cohorts, or corporate training? Send us a message directly below.",
          alignment: "left",
        }),
        makeBlock("ContactForm", "contact-form-live", {
          heading: "Direct Inquiry",
          subheading:
            "Fill out the form and your inquiry goes straight to our academy inbox. We typically reply within one business day.",
          submitLabel: "Send Message",
          showContactSidebar: "yes",
        }),
        makeBlock("FAQAccordion", "contact-faq", {
          heading: "Common Questions",
          subheading: "Answers to the most frequent questions prospective learners ask.",
          items: [
            {
              question: "Do you offer group or corporate enrollments?",
              answer: "Yes — mention your team size in the form above and we will prepare a custom training plan.",
            },
            {
              question: "Can I speak with an advisor before enrolling?",
              answer: "Absolutely. Send us a note with your goals and we will recommend the best starting course.",
            },
          ],
        }),
      ],
    },
  };
}

export const SITE_TEMPLATES: SiteTemplateDefinition[] = [
  // 1. ATELIER EDITORIAL
  {
    id: "atelier",
    name: "Atelier Editorial",
    category: "Editorial & Design",
    description: "Warm magazine-inspired serif typography, generous whitespace, and a curated list-style course index.",
    layoutSummary: "Split Hero (Left Image) → List Course Index → Story Split → Quotes → CTA",
    previewColors: ["#fbf9f5", "#1c1917", "#b45309"],
    theme: {
      primaryColor: "#b45309",
      secondaryColor: "#1c1917",
      accentColor: "#d97706",
      surfaceMode: "warm" as SurfaceMode,
      fontPairing: "editorial" as FontPairing,
      buttonRadius: "none" as ButtonRadius,
    },
    headerStyle: "clean",
    footerStyle: "columns",
    buildPages: (academyName) => [
      {
        slug: "home",
        title: "Home",
        page_type: "home",
        show_in_nav: true,
        nav_order: 0,
        seo_description: `${academyName} — Curated courses and practical mentorship.`,
        data: {
          root: { props: { title: academyName } },
          content: [
            makeBlock("HeroSplit", "atelier-hero", {
              eyebrow: "Independent Learning Atelier",
              headline: `Craft Your Mastery at ${academyName}`,
              subheadline:
                "Thoughtfully authored courses, intimate live critiques, and timeless skills taught by working practitioners.",
              primaryCtaLabel: "Explore Courses",
              primaryCtaHref: "/courses",
              secondaryCtaLabel: "Read Our Story",
              secondaryCtaHref: "/about",
              imageUrl:
                "https://images.unsplash.com/photo-1513258496099-48168024aec0?q=80&w=1400&auto=format&fit=crop",
              imagePosition: "left",
              tone: "warm",
            }),
            makeBlock("CourseCatalog", "atelier-courses", {
              heading: "Current Curriculum",
              subheading: "Explore our published courses — built for depth rather than speed.",
              layout: "list",
              showSearch: "no",
              showFilters: "no",
              maxItems: 4,
              viewAllLabel: "View Full Catalog",
            }),
            makeBlock("SplitSection", "atelier-story", {
              eyebrow: "The Atelier Approach",
              heading: "Why Fewer, Deeper Courses Produce Stronger Graduates",
              body: "We focus on studio-grade clarity: clear lessons, deliberate practice, and direct feedback from people who do the work every day.",
              bullets: [
                { text: "Editorially refined lessons with zero filler" },
                { text: "Real portfolio assignments reviewed by mentors" },
                { text: "Lifetime access to curriculum updates" },
              ],
              ctaLabel: "About Us",
              ctaHref: "/about",
              imageUrl:
                "https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?q=80&w=1400&auto=format&fit=crop",
              imageSide: "right",
            }),
            makeBlock("Testimonials", "atelier-quotes", {
              heading: "Voices From Our Alumni",
              items: [
                {
                  quote: "Every lesson felt intentional. I rebuilt my entire portfolio within a month.",
                  name: "Chipo Mwanza",
                  role: "Creative Strategist",
                },
                {
                  quote: "Finally an online school that values substance and real mentorship over hype.",
                  name: "Lombe Katongo",
                  role: "Design Lead",
                },
                {
                  quote: "The critique sessions alone were worth ten times the tuition.",
                  name: "Mutale Banda",
                  role: "Independent Consultant",
                },
              ],
            }),
            makeBlock("CTABanner", "atelier-cta", {
              heading: "Begin Your Next Chapter",
              subheading: "Browse open enrollments or write to our team with your learning goals.",
              buttonLabel: "View All Courses",
              buttonHref: "/courses",
              secondaryLabel: "Get in Touch",
              secondaryHref: "/contact",
            }),
          ],
        },
      },
      defaultCoursesPage(academyName, "list"),
      defaultAboutPage(academyName, "editorial"),
      defaultContactPage(academyName),
    ],
  },

  // 2. FORGE TECH BOOTCAMP
  {
    id: "forge",
    name: "Forge Tech Bootcamp",
    category: "Tech & Engineering",
    description: "High-contrast dark engineering aesthetic built for intensive coding, AI, and career accelerators.",
    layoutSummary: "Dark Showcase Hero → Partner Bar → Live Metrics → Tracks → Grid Catalog → Tuition",
    previewColors: ["#080c16", "#075BEB", "#00B9F4"],
    theme: {
      primaryColor: "#075BEB",
      secondaryColor: "#050D20",
      accentColor: "#00B9F4",
      surfaceMode: "dark" as SurfaceMode,
      fontPairing: "technical" as FontPairing,
      buttonRadius: "xl" as ButtonRadius,
    },
    headerStyle: "clean",
    showAnnouncement: true,
    announcementTemplate: (name) => `Applications open for upcoming live cohorts at ${name}`,
    footerStyle: "dark",
    buildPages: (academyName) => [
      {
        slug: "home",
        title: "Home",
        page_type: "home",
        show_in_nav: true,
        nav_order: 0,
        seo_description: `${academyName} — Hands-on technical training and career-ready tracks.`,
        data: {
          root: { props: { title: academyName } },
          content: [
            makeBlock("HeroShowcase", "forge-hero", {
              badge: "COHORT ENROLLMENT OPEN",
              headline: `Ship Production Skills With ${academyName}`,
              subheadline:
                "Skip passive tutorials. Build real-world systems with structured sprints, AI practice labs, and senior mentor code reviews.",
              ctaLabel: "Explore Programs",
              ctaHref: "/courses",
              highlight1: "Project-First Sprints",
              highlight2: "AI Practice Studio",
              highlight3: "Verified Certificates",
              previewImageUrl:
                "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?q=80&w=1400&auto=format&fit=crop",
            }),
            makeBlock("LogoCloud", "forge-logos", {
              label: "Alumni & teams building at",
              partners: [
                { name: "NovaCloud" },
                { name: "ZedStack" },
                { name: "Kalahari Systems" },
                { name: "Meridian Labs" },
                { name: "Apex FinTech" },
              ],
            }),
            makeBlock("StatsBar", "forge-stats", { mode: "live", items: [] }),
            makeBlock("ProgramsGrid", "forge-tracks", {
              heading: "Training Formats",
              subheading: "Structured around shipping tangible deliverables every week.",
              programs: [
                {
                  tag: "SELF-PACED",
                  title: "Core Technical Tracks",
                  description: "Deep-dive lessons, guided exercises, and hands-on checkpoints on your schedule.",
                  ctaLabel: "Browse Courses",
                  ctaHref: "/courses",
                },
                {
                  tag: "LIVE COHORT",
                  title: "8-Week Applied Bootcamp",
                  description: "Live studio sessions, peer demos, and capstone reviews with senior engineers.",
                  ctaLabel: "Request Syllabus",
                  ctaHref: "/contact",
                },
                {
                  tag: "ENTERPRISE",
                  title: "Team Engineering Upskilling",
                  description: "Private cohorts tailored to your company's stack and productivity goals.",
                  ctaLabel: "Talk to Sales",
                  ctaHref: "/contact",
                },
              ],
            }),
            makeBlock("CourseCatalog", "forge-courses", {
              heading: "Open Courses & Labs",
              subheading: "Start learning immediately with our published technical curriculum.",
              layout: "grid",
              showSearch: "no",
              showFilters: "no",
              maxItems: 6,
              viewAllLabel: "All Courses",
            }),
            makeBlock("PricingTiers", "forge-pricing", {
              heading: "Tuition & Access",
              subheading: "Flexible enrollment options for individuals and engineering teams.",
              tiers: [
                {
                  name: "Self-Paced",
                  price: "Per Course",
                  description: "Buy individual courses or enroll in free starter tracks.",
                  featuresCsv: "Full HD curriculum\nHands-on exercises\nVerified certificate",
                  ctaLabel: "Explore Catalog",
                  ctaHref: "/courses",
                  highlighted: "no",
                },
                {
                  name: "Cohort Intensive",
                  price: "Mentored Track",
                  description: "Weekly live classes, accountability, and direct feedback.",
                  featuresCsv: "Live weekly labs\nDirect mentor Q&A\nCapstone review\nVerified credential",
                  ctaLabel: "Apply Now",
                  ctaHref: "/contact",
                  highlighted: "yes",
                },
                {
                  name: "Team License",
                  price: "Custom",
                  description: "Dedicated seats and progress dashboards for organizations.",
                  featuresCsv: "Custom onboarding\nDedicated cohort\nAdmin analytics",
                  ctaLabel: "Contact Team",
                  ctaHref: "/contact",
                  highlighted: "no",
                },
              ],
            }),
            makeBlock("CTABanner", "forge-cta", {
              heading: "Ready to Level Up Your Technical Edge?",
              subheading: "Enroll in a course today or speak with our admissions mentors.",
              buttonLabel: "Start Learning",
              buttonHref: "/courses",
              secondaryLabel: "Ask a Question",
              secondaryHref: "/contact",
            }),
          ],
        },
      },
      defaultCoursesPage(academyName, "grid"),
      defaultAboutPage(academyName, "bootcamp"),
      defaultContactPage(academyName),
    ],
  },

  // 3. OXBRIDGE HERITAGE
  {
    id: "heritage",
    name: "Oxbridge Heritage",
    category: "University & Academic",
    description: "Distinguished institutional university aesthetic with announcement bar, serif headings, and faculty directory.",
    layoutSummary: "Announcement Bar → Full-Bleed Academic Hero → 4 Pillars → Faculty → Catalog → FAQ",
    previewColors: ["#fdfbf7", "#78350f", "#1e293b"],
    theme: {
      primaryColor: "#78350f",
      secondaryColor: "#292524",
      accentColor: "#b45309",
      surfaceMode: "warm" as SurfaceMode,
      fontPairing: "heritage" as FontPairing,
      buttonRadius: "md" as ButtonRadius,
    },
    headerStyle: "institutional",
    showAnnouncement: true,
    announcementTemplate: (name) => `Academic Admissions Open • ${name} Certificate & Diploma Programs`,
    footerStyle: "dark",
    buildPages: (academyName) => [
      {
        slug: "home",
        title: "Home",
        page_type: "home",
        show_in_nav: true,
        nav_order: 0,
        seo_description: `${academyName} — Academic excellence, faculty mentorship, and recognized credentials.`,
        data: {
          root: { props: { title: academyName } },
          content: [
            makeBlock("HeroEditorial", "heritage-hero", {
              eyebrow: "Established Academic Standards",
              headline: `Advancing Knowledge & Scholarship at ${academyName}`,
              subheadline:
                "Structured courses, distinguished faculty, and rigorous assessment designed for students and professionals.",
              ctaLabel: "Explore Academic Programs",
              ctaHref: "/courses",
              backgroundImageUrl:
                "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?q=80&w=1600&auto=format&fit=crop",
              overlayOpacity: "60",
              alignment: "center",
            }),
            makeBlock("FeatureGrid", "heritage-pillars", {
              eyebrow: "Academic Foundations",
              heading: "Four Pillars of Our Curriculum",
              subheading: "Built on structured progression, scholarship, and verifiable assessment.",
              columns: "4",
              items: [
                { icon: "grad", title: "Faculty-Led", description: "Courses authored and supervised by subject specialists." },
                { icon: "book", title: "Rigorous Syllabus", description: "Clear learning objectives and structured assessments." },
                { icon: "shield", title: "Verified Awards", description: "Tamper-proof certificates with public verification IDs." },
                { icon: "users", title: "Scholar Community", description: "Collaborative classrooms and academic discussions." },
              ],
            }),
            makeBlock("CourseCatalog", "heritage-courses", {
              heading: "Departments & Courses",
              subheading: "Review currently open courses and enroll directly online.",
              layout: "grid",
              showSearch: "no",
              showFilters: "no",
              maxItems: 6,
              viewAllLabel: "Full Academic Catalog",
            }),
            makeBlock("FacultyGrid", "heritage-faculty", {
              eyebrow: "Distinguished Faculty",
              heading: "Guided by Experienced Educators",
              members: [
                {
                  name: "Prof. Mwila Kunda",
                  role: "Dean of Curriculum",
                  bio: "Leads academic quality and multidisciplinary program design.",
                  photoUrl: "https://images.unsplash.com/photo-1560250097-0b93528c311a?q=80&w=600&auto=format&fit=crop",
                },
                {
                  name: "Dr. Natasha Phiri",
                  role: "Senior Lecturer",
                  bio: "Specializes in applied research, student assessment, and capstone advising.",
                  photoUrl: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=600&auto=format&fit=crop",
                },
                {
                  name: "Samuel Zulu",
                  role: "Director of Admissions",
                  bio: "Supports incoming scholars with course placement and study planning.",
                  photoUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=600&auto=format&fit=crop",
                },
              ],
            }),
            makeBlock("FAQAccordion", "heritage-faq", {
              heading: "Admissions & Academic FAQ",
              subheading: "Key information for prospective students and sponsors.",
              items: [
                {
                  question: "Are certificates publicly verifiable?",
                  answer: "Yes, every certificate includes a unique verification link employers and institutions can validate.",
                },
                {
                  question: "How do live classes work?",
                  answer: "Enrolled students access scheduled sessions, study materials, and assignments right inside the Classroom.",
                },
              ],
            }),
            makeBlock("CTABanner", "heritage-cta", {
              heading: "Enroll for the Upcoming Term",
              subheading: "Explore open courses or contact our admissions office for guidance.",
              buttonLabel: "View Courses",
              buttonHref: "/courses",
              secondaryLabel: "Contact Admissions",
              secondaryHref: "/contact",
            }),
          ],
        },
      },
      defaultCoursesPage(academyName, "grid"),
      defaultAboutPage(academyName, "institutional"),
      defaultContactPage(academyName),
    ],
  },

  // 4. CREATOR STUDIO
  {
    id: "creator",
    name: "Creator Studio",
    category: "Solo Educator & Coach",
    description: "Warm personal-brand storefront with portrait hero, intro video showcase, and mentorship tiers.",
    layoutSummary: "Portrait Split Hero → Intro Video → Courses → Student Reviews → Mentorship Tiers",
    previewColors: ["#ffffff", "#be185d", "#fdf2f8"],
    theme: {
      primaryColor: "#be185d",
      secondaryColor: "#1f2937",
      accentColor: "#f59e0b",
      surfaceMode: "light" as SurfaceMode,
      fontPairing: "modern" as FontPairing,
      buttonRadius: "full" as ButtonRadius,
    },
    headerStyle: "floating",
    footerStyle: "minimal",
    buildPages: (academyName) => [
      {
        slug: "home",
        title: "Home",
        page_type: "home",
        show_in_nav: true,
        nav_order: 0,
        seo_description: `Learn directly with ${academyName} — courses, playbooks, and coaching.`,
        data: {
          root: { props: { title: academyName } },
          content: [
            makeBlock("HeroSplit", "creator-hero", {
              eyebrow: "Creator-Led Academy",
              headline: `Learn Directly From Real Experience at ${academyName}`,
              subheadline:
                "No bloated theory. Practical step-by-step playbooks, templates, and live office hours designed to get you results fast.",
              primaryCtaLabel: "See My Courses",
              primaryCtaHref: "/courses",
              secondaryCtaLabel: "Work With Me",
              secondaryCtaHref: "/contact",
              imageUrl:
                "https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?q=80&w=1200&auto=format&fit=crop",
              imagePosition: "right",
              tone: "light",
            }),
            makeBlock("VideoShowcase", "creator-video", {
              heading: "A 2-Minute Welcome Inside the Studio",
              caption: "Watch how our lessons, downloadable templates, and live Q&As help students ship faster.",
              videoUrl: "",
            }),
            makeBlock("CourseCatalog", "creator-courses", {
              heading: "Courses & Playbooks",
              subheading: "Start with a focused course and build momentum this week.",
              layout: "grid",
              showSearch: "no",
              showFilters: "no",
              maxItems: 6,
              viewAllLabel: "Browse All",
            }),
            makeBlock("Testimonials", "creator-reviews", {
              heading: "Student Transformations",
              items: [
                {
                  quote: "I landed my first paying client two weeks after completing the masterclass.",
                  name: "Thandiwe N.",
                  role: "Freelance Designer",
                },
                {
                  quote: "Clear, honest teaching. Zero fluff and tons of practical examples I actually used.",
                  name: "Bwalya K.",
                  role: "Founder",
                },
                {
                  quote: "The live Q&A sessions gave me clarity I could never get from random videos.",
                  name: "Joshua M.",
                  role: "Content Creator",
                },
              ],
            }),
            makeBlock("CTABanner", "creator-cta", {
              heading: "Ready to Build Alongside Me?",
              subheading: "Pick your first course or send a message if you are not sure where to start.",
              buttonLabel: "Explore Courses",
              buttonHref: "/courses",
              secondaryLabel: "Send a Message",
              secondaryHref: "/contact",
            }),
          ],
        },
      },
      defaultCoursesPage(academyName, "grid"),
      defaultAboutPage(academyName, "creator"),
      defaultContactPage(academyName),
    ],
  },

  // 5. APEX EXECUTIVE
  {
    id: "executive",
    name: "Apex Executive",
    category: "Corporate & B2B",
    description: "Crisp executive & enterprise training layout with partner strip, ROI metrics, and consultation pathways.",
    layoutSummary: "Left Editorial Hero → Partner Logos → ROI Stats → Corporate Tracks → Courses",
    previewColors: ["#ffffff", "#0f172a", "#0284c7"],
    theme: {
      primaryColor: "#0284c7",
      secondaryColor: "#0f172a",
      accentColor: "#0ea5e9",
      surfaceMode: "light" as SurfaceMode,
      fontPairing: "modern" as FontPairing,
      buttonRadius: "md" as ButtonRadius,
    },
    headerStyle: "clean",
    footerStyle: "dark",
    buildPages: (academyName) => [
      {
        slug: "home",
        title: "Home",
        page_type: "home",
        show_in_nav: true,
        nav_order: 0,
        seo_description: `${academyName} — Executive education and corporate workforce upskilling.`,
        data: {
          root: { props: { title: academyName } },
          content: [
            makeBlock("HeroEditorial", "exec-hero", {
              eyebrow: "Executive & Workforce Learning",
              headline: `Equip Your Organization for What Comes Next`,
              subheadline: `${academyName} delivers measurable capability building for leaders, managers, and high-performing teams.`,
              ctaLabel: "Explore Programs",
              ctaHref: "/courses",
              backgroundImageUrl:
                "https://images.unsplash.com/photo-1497366216548-37526070297c?q=80&w=1600&auto=format&fit=crop",
              overlayOpacity: "75",
              alignment: "left",
            }),
            makeBlock("LogoCloud", "exec-partners", {
              label: "Partnering with forward-thinking organizations",
              partners: [
                { name: "Meridian Bank" },
                { name: "Copperbelt Energy" },
                { name: "Zambezi Logistics" },
                { name: "Continental Advisory" },
                { name: "Savanna Telecom" },
              ],
            }),
            makeBlock("StatsBar", "exec-stats", { mode: "live", items: [] }),
            makeBlock("ProgramsGrid", "exec-tracks", {
              heading: "Enterprise & Executive Solutions",
              subheading: "Flexible delivery for individual leaders and company-wide rollouts.",
              programs: [
                {
                  tag: "LEADERSHIP",
                  title: "Executive Briefings",
                  description: "High-impact strategy sessions built for C-suite and senior managers.",
                  ctaLabel: "Request Briefing",
                  ctaHref: "/contact",
                },
                {
                  tag: "TEAMS",
                  title: "Department Upskilling",
                  description: "Role-specific courses with tracked progress and completion reports.",
                  ctaLabel: "Browse Courses",
                  ctaHref: "/courses",
                },
                {
                  tag: "CUSTOM",
                  title: "Bespoke Corporate Academy",
                  description: "Tailored case studies, private cohorts, and ongoing advisory support.",
                  ctaLabel: "Book Consultation",
                  ctaHref: "/contact",
                },
              ],
            }),
            makeBlock("CourseCatalog", "exec-courses", {
              heading: "Certified Professional Courses",
              subheading: "Open-enrollment programs for professionals and corporate teams.",
              layout: "grid",
              showSearch: "no",
              showFilters: "no",
              maxItems: 6,
              viewAllLabel: "View Full Catalog",
            }),
            makeBlock("CTABanner", "exec-cta", {
              heading: "Build a High-Impact Training Plan",
              subheading: "Connect with our advisory team to discuss courses or private cohorts.",
              buttonLabel: "Request Proposal",
              buttonHref: "/contact",
              secondaryLabel: "View Courses",
              secondaryHref: "/courses",
            }),
          ],
        },
      },
      defaultCoursesPage(academyName, "grid"),
      defaultAboutPage(academyName, "institutional"),
      defaultContactPage(academyName),
    ],
  },

  // 6. KINETIC CAMPUS
  {
    id: "kinetic",
    name: "Kinetic Campus",
    category: "Modern & Vibrant",
    description: "Energetic modern campus aesthetic with floating pill navigation and interactive course discovery right on the homepage.",
    layoutSummary: "Floating Header → Split Hero → Interactive Searchable Catalog → Pillars → Reviews",
    previewColors: ["#ffffff", "#6500F5", "#00B9F4"],
    theme: {
      primaryColor: "#6500F5",
      secondaryColor: "#09152B",
      accentColor: "#00B9F4",
      surfaceMode: "light" as SurfaceMode,
      fontPairing: "modern" as FontPairing,
      buttonRadius: "full" as ButtonRadius,
    },
    headerStyle: "floating",
    footerStyle: "columns",
    buildPages: (academyName) => [
      {
        slug: "home",
        title: "Home",
        page_type: "home",
        show_in_nav: true,
        nav_order: 0,
        seo_description: `${academyName} — Interactive modern online campus.`,
        data: {
          root: { props: { title: academyName } },
          content: [
            makeBlock("HeroSplit", "kinetic-hero", {
              eyebrow: "Interactive Learning Campus",
              headline: `Learn Faster, Practice Smarter at ${academyName}`,
              subheadline:
                "Interactive courses, live classrooms, and instant feedback built for the next generation of creators and builders.",
              primaryCtaLabel: "Browse All Courses",
              primaryCtaHref: "/courses",
              secondaryCtaLabel: "Meet the Academy",
              secondaryCtaHref: "/about",
              imageUrl:
                "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?q=80&w=1400&auto=format&fit=crop",
              imagePosition: "right",
              tone: "light",
            }),
            makeBlock("StatsBar", "kinetic-stats", { mode: "live", items: [] }),
            makeBlock("CourseCatalog", "kinetic-courses", {
              heading: "Find Your Next Course",
              subheading: "Search and filter our live academy catalog right here.",
              layout: "grid",
              showSearch: "yes",
              showFilters: "yes",
              maxItems: 6,
              viewAllLabel: "Open Full Catalog Page",
            }),
            makeBlock("FeatureGrid", "kinetic-features", {
              eyebrow: "Built for Momentum",
              heading: "Why Students Love Learning Here",
              subheading: "Modern tools that keep you engaged from lesson one to graduation.",
              columns: "3",
              items: [
                { icon: "rocket", title: "Action-First Lessons", description: "Short, focused modules with real practical exercises." },
                { icon: "sparkles", title: "AI-Assisted Practice", description: "Practice concepts interactively between live classes." },
                { icon: "award", title: "Recognized Certificates", description: "Graduate with verified credentials ready to share." },
              ],
            }),
            makeBlock("Testimonials", "kinetic-reviews", {
              heading: "Loved by Learners",
              items: [
                {
                  quote: "So easy to stay consistent — the platform and instructors keep you moving forward.",
                  name: "Chilufya M.",
                  role: "Cohort Graduate",
                },
                {
                  quote: "I took one free course and immediately enrolled in two more.",
                  name: "Mwape S.",
                  role: "University Student",
                },
                {
                  quote: "Practical, modern, and genuinely fun to learn on.",
                  name: "Nelly T.",
                  role: "Marketing Lead",
                },
              ],
            }),
            makeBlock("CTABanner", "kinetic-cta", {
              heading: "Jump Into Your First Lesson Today",
              subheading: "Create your student account in seconds and start learning.",
              buttonLabel: "Explore Courses",
              buttonHref: "/courses",
              secondaryLabel: "Contact Us",
              secondaryHref: "/contact",
            }),
          ],
        },
      },
      defaultCoursesPage(academyName, "grid"),
      defaultAboutPage(academyName, "creator"),
      defaultContactPage(academyName),
    ],
  },

  // 7. NORDIC MINIMAL
  {
    id: "nordic",
    name: "Nordic Minimal",
    category: "Minimalist & Clean",
    description: "Ultra-clean Swiss typographic architecture — distraction-free, stark contrast, zero clutter.",
    layoutSummary: "Minimal Typographic Hero → Clean List Catalog → Editorial Philosophy → FAQ → Minimal Footer",
    previewColors: ["#ffffff", "#0f172a", "#64748b"],
    theme: {
      primaryColor: "#0f172a",
      secondaryColor: "#1e293b",
      accentColor: "#075BEB",
      surfaceMode: "light" as SurfaceMode,
      fontPairing: "minimal" as FontPairing,
      buttonRadius: "none" as ButtonRadius,
    },
    headerStyle: "centered",
    footerStyle: "minimal",
    buildPages: (academyName) => [
      {
        slug: "home",
        title: "Home",
        page_type: "home",
        show_in_nav: true,
        nav_order: 0,
        seo_description: `${academyName} — Focused courses designed for clarity.`,
        data: {
          root: { props: { title: academyName } },
          content: [
            makeBlock("HeroMinimal", "nordic-hero", {
              eyebrow: academyName,
              headline: "Focused education. Zero distractions.",
              subheadline:
                "Clear, structured courses designed to help you master essential modern skills without noise.",
              ctaLabel: "Browse Catalog",
              ctaHref: "/courses",
              secondaryLabel: "About the Academy",
              secondaryHref: "/about",
            }),
            makeBlock("CourseCatalog", "nordic-courses", {
              heading: "Published Courses",
              subheading: "Everything currently open for enrollment.",
              layout: "list",
              showSearch: "no",
              showFilters: "no",
              maxItems: 5,
              viewAllLabel: "All Courses",
            }),
            makeBlock("Spacer", "nordic-div", { size: "sm", showLine: "yes" }),
            makeBlock("RichText", "nordic-philosophy", {
              heading: "How We Teach",
              body: `At ${academyName}, we believe simplicity accelerates mastery. Every module is stripped down to the clearest explanations, practical drills, and real feedback.\n\nNo gimmicks, no endless fluff — just structured learning you can apply immediately in your work.`,
              maxWidth: "md",
            }),
            makeBlock("FAQAccordion", "nordic-faq", {
              heading: "Questions",
              subheading: "",
              items: [
                {
                  question: "How long do I have access to a course?",
                  answer: "Once enrolled, you retain ongoing access to lessons, updates, and your certificate.",
                },
                {
                  question: "Can I contact an instructor if I get stuck?",
                  answer: "Yes — reach out via the classroom discussions or our Contact page anytime.",
                },
              ],
            }),
            makeBlock("CTABanner", "nordic-cta", {
              heading: "Start Learning With Clarity",
              subheading: "Browse open courses or get in touch with our team.",
              buttonLabel: "View Catalog",
              buttonHref: "/courses",
              secondaryLabel: "Contact",
              secondaryHref: "/contact",
            }),
          ],
        },
      },
      defaultCoursesPage(academyName, "list"),
      defaultAboutPage(academyName, "editorial"),
      defaultContactPage(academyName),
    ],
  },

  // 8. COHORT LIVE HUB
  {
    id: "cohort",
    name: "Cohort Live Hub",
    category: "Live Classes & Community",
    description: "Built for live-cohort schools, tutoring centers, and interactive workshops with strong mentor visibility.",
    layoutSummary: "Cohort Hero → Learning Tracks → Live Catalog → Mentors Grid → Reviews → CTA",
    previewColors: ["#f8fafc", "#059669", "#0f172a"],
    theme: {
      primaryColor: "#059669",
      secondaryColor: "#0f172a",
      accentColor: "#10b981",
      surfaceMode: "light" as SurfaceMode,
      fontPairing: "modern" as FontPairing,
      buttonRadius: "xl" as ButtonRadius,
    },
    headerStyle: "clean",
    showAnnouncement: true,
    announcementTemplate: (name) => `Live Weekly Classes & Mentorship Open at ${name}`,
    footerStyle: "columns",
    buildPages: (academyName) => [
      {
        slug: "home",
        title: "Home",
        page_type: "home",
        show_in_nav: true,
        nav_order: 0,
        seo_description: `${academyName} — Live cohorts, interactive classrooms, and guided courses.`,
        data: {
          root: { props: { title: academyName } },
          content: [
            makeBlock("HeroShowcase", "cohort-hero", {
              badge: "LIVE COHORTS & GUIDED CLASSES",
              headline: `Learn Together in Real Time at ${academyName}`,
              subheadline:
                "Combine structured courses with live weekly classes, peer accountability, and dedicated instructor mentorship.",
              ctaLabel: "Join a Course",
              ctaHref: "/courses",
              highlight1: "Live Interactive Classes",
              highlight2: "Recorded Replays",
              highlight3: "Direct Mentor Feedback",
              previewImageUrl:
                "https://images.unsplash.com/photo-1515187029135-18ee286d815b?q=80&w=1400&auto=format&fit=crop",
            }),
            makeBlock("ProgramsGrid", "cohort-formats", {
              heading: "How Our Cohorts Work",
              subheading: "Structured around live engagement so you never learn alone.",
              programs: [
                {
                  tag: "WEEKLY LIVE",
                  title: "Interactive Live Sessions",
                  description: "Join live classes with screen sharing, Q&A, and guided exercises.",
                  ctaLabel: "Explore Courses",
                  ctaHref: "/courses",
                },
                {
                  tag: "CLASSROOM",
                  title: "Assignments & Materials",
                  description: "Access study packs, submit assignments, and track your gradebook.",
                  ctaLabel: "Learn More",
                  ctaHref: "/about",
                },
                {
                  tag: "1-ON-1 SUPPORT",
                  title: "Private Tutoring & Coaching",
                  description: "Book tailored sessions with instructors for personalized guidance.",
                  ctaLabel: "Contact Us",
                  ctaHref: "/contact",
                },
              ],
            }),
            makeBlock("CourseCatalog", "cohort-courses", {
              heading: "Open Cohorts & Courses",
              subheading: "Enroll in upcoming classes or start self-paced prep modules today.",
              layout: "grid",
              showSearch: "no",
              showFilters: "no",
              maxItems: 6,
              viewAllLabel: "View All Courses",
            }),
            makeBlock("FacultyGrid", "cohort-mentors", {
              eyebrow: "Your Mentors",
              heading: "Meet Our Live Class Instructors",
              members: [
                {
                  name: "Lead Tutor",
                  role: "Principal Instructor",
                  bio: "Hosts weekly live labs and guides learners through real-world projects.",
                  photoUrl: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=600&auto=format&fit=crop",
                },
                {
                  name: "Cohort Coach",
                  role: "Workshop Facilitator",
                  bio: "Runs interactive practice sessions and gives personalized assignment reviews.",
                  photoUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=600&auto=format&fit=crop",
                },
                {
                  name: "Community Lead",
                  role: "Student Success",
                  bio: "Keeps every cohort connected, motivated, and on track to graduate.",
                  photoUrl: "https://images.unsplash.com/photo-1580489944761-15a19d654956?q=80&w=600&auto=format&fit=crop",
                },
              ],
            }),
            makeBlock("CTABanner", "cohort-cta", {
              heading: "Save Your Seat in the Next Cohort",
              subheading: "Explore open courses or message our admissions team with questions.",
              buttonLabel: "Browse Courses",
              buttonHref: "/courses",
              secondaryLabel: "Contact Admissions",
              secondaryHref: "/contact",
            }),
          ],
        },
      },
      defaultCoursesPage(academyName, "grid"),
      defaultAboutPage(academyName, "bootcamp"),
      defaultContactPage(academyName),
    ],
  },
];

export function getSiteTemplateById(id: string): SiteTemplateDefinition {
  return SITE_TEMPLATES.find((t) => t.id === id) || SITE_TEMPLATES[0];
}

export function buildTemplateHeaderConfig(
  template: SiteTemplateDefinition,
  academyName: string
): SiteHeaderConfig {
  return {
    style: template.headerStyle,
    showAnnouncement: Boolean(template.showAnnouncement),
    announcementText: template.announcementTemplate
      ? template.announcementTemplate(academyName)
      : `Welcome to ${academyName}`,
    ctaLabel: "Explore Courses",
    ctaHref: "/courses",
    links: [
      { id: "nav-home", label: "Home", href: "/" },
      { id: "nav-courses", label: "Courses", href: "/courses" },
      { id: "nav-about", label: "About", href: "/about" },
      { id: "nav-contact", label: "Contact", href: "/contact" },
    ],
  };
}

export function buildTemplateFooterConfig(
  template: SiteTemplateDefinition,
  academyName: string
): SiteFooterConfig {
  return {
    style: template.footerStyle,
    tagline: `Practical courses, live learning, and verified credentials at ${academyName}.`,
    copyright: `© ${new Date().getFullYear()} ${academyName}. All rights reserved.`,
    columns: [
      {
        title: "Explore",
        links: [
          { label: "Home", href: "/" },
          { label: "All Courses", href: "/courses" },
          { label: "About Us", href: "/about" },
          { label: "Contact", href: "/contact" },
        ],
      },
      {
        title: "Learners",
        links: [
          { label: "Student Dashboard", href: "/dashboard" },
          { label: "Classroom", href: "/classroom" },
          { label: "AI Practice", href: "/practice" },
        ],
      },
    ],
    socials: {},
  };
}
