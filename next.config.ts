import { createMDX } from "fumadocs-mdx/next";
import type { NextConfig } from "next";
import { execFileSync } from "node:child_process";

function getCommitHash() {
  const deploymentHash =
    process.env.VERCEL_GIT_COMMIT_SHA ||
    process.env.CF_PAGES_COMMIT_SHA ||
    process.env.COMMIT_REF;
  if (deploymentHash && /^[a-f0-9]{7,40}$/i.test(deploymentHash)) {
    return deploymentHash;
  }

  try {
    return execFileSync("git", ["rev-parse", "HEAD"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return "";
  }
}

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "cdn.discordapp.com",
        pathname: "/avatars/**",
      },
      {
        protocol: "https",
        hostname: "cdn.discordapp.com",
        pathname: "/clan-badges/**",
      },
    ],
  },
  // Preserve navigation headers so Markdown negotiation can leave React requests alone.
  skipProxyUrlNormalize: true,
  env: { NEXT_PUBLIC_COMMIT_HASH: getCommitHash() },
  // LAN and Tailscale addresses, plus Cloudflare quick tunnels for previews.
  allowedDevOrigins: [
    "192.168.1.39",
    "100.73.17.117",
    "100.119.174.10",
    "*.trycloudflare.com",
  ],
  async rewrites() {
    return [
      { source: "/_nf", destination: "/nf" },
      { source: "/r/:path*", destination: "/redirect/:path*" },
      { source: "/hub/p.js", destination: "https://portus.sh/p.js" },
      { source: "/hub/e", destination: "https://portus.sh/api/e" },
    ];
  },
  async redirects() {
    return [
      ...["/sitemap", "/sm.xml"].map((source) => ({
        source,
        destination: "/sitemap.xml",
        permanent: true,
      })),
      // Top-level pages are tabs of / now: /?tab=dev, /?tab=more.
      ...["/dev", "/developing"].map((source) => ({
        source,
        destination: "/?tab=dev",
        permanent: true,
      })),
      // Any ?page=… on /more is carried over to /?tab=more&page=….
      { source: "/more", destination: "/?tab=more", permanent: true },
      { source: "/nt", destination: "/newtab", permanent: true },
      // The CMS renders links between posts as /posts/<slug>.
      { source: "/posts", destination: "/blog", permanent: true },
      { source: "/posts/:slug", destination: "/blog/:slug", permanent: true },
      // The profile page lives at /?tab=profile and is kept off the navbar.
      { source: "/profile", destination: "/?tab=profile", permanent: false },
      // Temporary, so a new donation page can replace it later.
      {
        source: "/donate",
        destination: "https://ezdn.app/yktn",
        permanent: false,
      },
      // Birthday, Ask and Socials are views of More: /?tab=more&page=….
      ...["birthday", "ask", "socials"].map((page) => ({
        source: `/${page}`,
        destination: `/?tab=more&page=${page}`,
        permanent: true,
      })),
    ];
  },
  experimental: {
    // Inline Tailwind CSS in <head> so it does not block first render.
    inlineCss: true,
    agentUpgrade: "security",
    agentFeedback: true,
  },
  turbopack: {
    rules: {
      "*.css": {
        condition: { not: { path: "*.module.css" } },
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default createMDX()(nextConfig);
