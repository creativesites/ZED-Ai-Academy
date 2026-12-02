import { Lora, Nunito, Sora } from "next/font/google";

// Manrope and Inter are loaded by the root layout (--font-manrope, --font-inter).
// These three back the Friendly, Classic and Bold brand font styles. preload:false keeps
// academies that don't use them from downloading them.
const nunito = Nunito({ subsets: ["latin"], weight: ["500", "600", "700", "800"], variable: "--font-site-nunito", display: "swap", preload: false });
const lora = Lora({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-site-lora", display: "swap", preload: false });
const sora = Sora({ subsets: ["latin"], weight: ["500", "600", "700", "800"], variable: "--font-site-sora", display: "swap", preload: false });

export const siteFontVariables = `${nunito.variable} ${lora.variable} ${sora.variable}`;
