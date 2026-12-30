import localFont from "next/font/local";

// Legacy template body font (`--logistiq-font`). CS Learn uses Inter for UI/body text.
// Export name kept for existing imports.
export const dmSans = localFont({
  src: "../fonts/inter.woff2",
  weight: "100 900",
  variable: "--logistiq-font",
  display: "swap",
});
