import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { GeistSans } from "geist/font/sans";
import { TooltipProvider } from "@/components/ui/tooltip";
import RouteShell from "./components/layout/route-shell";
import favicon from "./icon.png";
import DeferredFonts from "./components/layout/deferred-fonts";
import { AnimateUIProvider } from "@animate-ui/react/provider";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "./fonts/index.css";
import "./globals.css";
import { HOME_CONTENT, SITE_URL } from "./lib/og/resolver";
import { agentMetaTags } from "./lib/agent-discovery";
import { THEME_COLORS, themeBootScript } from "./lib/theme";
export const metadata: Metadata = {
  title: HOME_CONTENT.title,
  description: HOME_CONTENT.description,
  metadataBase: new URL(SITE_URL),
  // Points agents at the site-wide search (see app/lib/agent-discovery.ts).
  other: agentMetaTags,
  icons: {
    icon: [
      {
        url: favicon.src,
        type: "image/png",
        sizes: "64x64",
      },
    ],
  },
};
export const viewport: Viewport = {
  themeColor: THEME_COLORS.dark,
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      data-theme="dark"
      data-scroll-behavior="smooth"
      className={`${GeistSans.variable} site-root dark font-sans`}
      // The boot script below changes the theme (and marks Instagram's in-app
      // browser) before React hydrates.
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
      </head>
      <body className="font-app-ui has-[[data-loading-overlay]]:overflow-hidden [margin:0] [overflow-x:hidden] [background:var(--page-background)] [color:var(--text)] [font-family:var(--font-site)] [min-height:100svh]">
        <AnimateUIProvider>
          <DeferredFonts />
          <TooltipProvider>
            <RouteShell>{children}</RouteShell>
          </TooltipProvider>
        </AnimateUIProvider>
        <Analytics />
        <SpeedInsights />
        <Script
          defer
          src="https://yuki.in.th/hub/p.js"
          data-site="prt_ubmv3htp0pks131pcobe"
          data-api="https://yuki.in.th/hub/e"
        />
      </body>
    </html>
  );
}
