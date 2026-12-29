import type { Metadata, Viewport } from "next";
import Script from "next/script";
import localFont from "next/font/local";
import RouteShell from "../components/layout/route-shell";
import favicon from "./icon.png";
import DeferredFonts from "../components/layout/deferred-fonts";
import DeferredAnalytics from "../components/layout/deferred-analytics";
import "./fonts/index.css";
import "./globals.css";
import { HOME_CONTENT, SITE_URL } from "../lib/og/resolver";
import { agentMetaTags } from "../lib/agent-discovery";
import { bootScript, THEME_COLOR } from "../lib/theme/theme";
import { OG_IMAGE } from "../lib/og/metadata";
import { prefetchDNS, preconnect, preload } from "react-dom";
import { API_ORIGIN } from "../lib/api-origin";
import Scrollbar from "../components/layout/scrollbar";
import SoundEffects from "../components/layout/sound-effects";
import InlineScript from "../components/layout/inline-script";
import { backgroundPreloadScript } from "../lib/theme/backgrounds";
import { thaiFontPreloadScript } from "../lib/i18n/thai-font";

// Geist, as geist/font/sans sets it up, but not preloaded: the site and the
// docs are set in Poppins (app/fonts), and only /mdeditor shows Geist, so
// preloading its 70 KB with every page held up the fonts actually shown.
const GeistSans = localFont({
  src: "../node_modules/geist/dist/fonts/geist-sans/Geist-Variable.woff2",
  variable: "--font-geist-sans",
  weight: "100 900",
  display: "swap",
  preload: false,
});

// Fetch the body weights of Poppins with the HTML, so they are in before
// first paint and swapping them in does not reflow the text.
const POPPINS_PRELOADS = [
  new URL(
    "./fonts/files/poppins/poppins-latin-400-normal.woff2",
    import.meta.url,
  ),
  new URL(
    "./fonts/files/poppins/poppins-latin-500-normal.woff2",
    import.meta.url,
  ),
];
// The same weights of Prompt, preloaded only for visitors who will see Thai.
const thaiFontScript = thaiFontPreloadScript(
  [
    new URL(
      "./fonts/files/prompt/prompt-thai-400-normal.woff2",
      import.meta.url,
    ),
    new URL(
      "./fonts/files/prompt/prompt-thai-500-normal.woff2",
      import.meta.url,
    ),
  ].map((font) => font.pathname),
);
export const metadata: Metadata = {
  title: HOME_CONTENT.title,
  description: HOME_CONTENT.description,
  metadataBase: new URL(SITE_URL),
  // Points agents at the site-wide search (see lib/agent-discovery.ts).
  other: agentMetaTags,
  // Site-wide share image for pages without their own (docs, 404).
  openGraph: {
    images: [
      {
        url: OG_IMAGE.path,
        width: OG_IMAGE.width,
        height: OG_IMAGE.height,
        type: "image/png",
      },
    ],
  },
  twitter: { card: "summary_large_image", images: [OG_IMAGE.path] },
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
  themeColor: THEME_COLOR,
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
  for (const font of POPPINS_PRELOADS) {
    preload(font.pathname, { as: "font", type: "font/woff2", crossOrigin: "" });
  }
  // The live status socket, the background video and its lookup all come
  // from the API: open that connection with the HTML instead of after
  // hydration (DNS + TLS are several round trips on a slow link). The covers
  // and activity icons only need their DNS looked up early.
  preconnect(API_ORIGIN, { crossOrigin: "anonymous" });
  prefetchDNS("https://i.scdn.co");
  prefetchDNS("https://cdn.discordapp.com");
  return (
    <html
      lang="en"
      data-theme="dark"
      data-scroll-behavior="smooth"
      className={`${GeistSans.variable} site-root dark font-sans`}
      // The boot script below marks Instagram's in-app browser before React
      // hydrates.
      suppressHydrationWarning
    >
      <head>
        <InlineScript html={bootScript} />
        <InlineScript html={thaiFontScript} />
        <InlineScript html={backgroundPreloadScript} />
      </head>
      <body className="font-app-ui has-[[data-loading-overlay]]:overflow-hidden [margin:0] [overflow-x:hidden] [background:var(--page-background)] [color:var(--text)] [font-family:var(--font-site)] [min-height:100svh]">
        <DeferredFonts />
        <RouteShell>{children}</RouteShell>
        {/* The page's own scrollbar; the browser's is hidden (globals.css). */}
        <Scrollbar />
        {/* Click and page-change sounds (React Bits' Sound Lab). */}
        <SoundEffects />
        <DeferredAnalytics />
        {/* Analytics per live domain, served through this origin's /hub rewrite. */}
        <Script id="hub-analytics" strategy="lazyOnload">
          {`var site = {
  "yuki.in.th": "prt_ubmv3htp0pks131pcobe",
  "yktn.moe": "prt_t18e3f6wapu88v7vxssi"
}[location.hostname];
if (site) {
  var s = document.createElement("script");
  s.defer = true;
  s.src = location.origin + "/hub/p.js";
  s.dataset.site = site;
  s.dataset.api = location.origin + "/hub/e";
  document.body.appendChild(s);
}`}
        </Script>
      </body>
    </html>
  );
}
