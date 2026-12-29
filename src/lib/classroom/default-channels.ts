/** The rooms every academy starts with. The website and the apps make the same ones. */
export const DEFAULT_CHANNELS = [
  {
    name: "general",
    display_name: "General Discussion",
    description: "Open lounge for all cohort members, questions and casual chat.",
    icon: "message-square",
    is_default: true,
  },
  {
    name: "homework-help",
    display_name: "Homework & Assignment Help",
    description: "Ask questions, share blockers, and collaborate on assignments.",
    icon: "help-circle",
    is_default: true,
  },
  {
    name: "project-showcase",
    display_name: "Project Showcase",
    description: "Share what you've built, show demos, and receive peer feedback.",
    icon: "sparkles",
    is_default: true,
  },
  {
    name: "resources",
    display_name: "Study Resources",
    description: "Useful articles, repositories, documentation, and cheat sheets.",
    icon: "book-open",
    is_default: true,
  },
];
