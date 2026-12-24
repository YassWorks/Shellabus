/** The only place fonts are loaded. Keep the two variable names when you change a font. */
import { Geist, Geist_Mono } from "next/font/google";

const sans = Geist({ subsets: ["latin"], variable: "--font-app-sans" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-app-mono" });

export const fontClasses = `${sans.variable} ${mono.variable}`;
