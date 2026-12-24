import type { Metadata, Viewport } from "next";
import { ImportProvider } from "@/components/import/import-provider";
import { ThemeColor } from "@/components/theme-color";
import { Toaster } from "@/components/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { APP_NAME } from "@/config";
import { fontClasses } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: APP_NAME, template: `%s | ${APP_NAME}` },
  description: "An empty learning platform. Drop in a course zip and learn, all in your browser.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`dark ${fontClasses}`}>
      <body>
        <ThemeColor />
        <TooltipProvider>
          <ImportProvider>{children}</ImportProvider>
        </TooltipProvider>
        <Toaster />
      </body>
    </html>
  );
}
