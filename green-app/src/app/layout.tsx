import type { Metadata } from "next";
import AnalyticsLinkTracker from "@/components/AnalyticsLinkTracker";
import AmbientMusic from "@/components/AmbientMusic";
import MathRenderer from "@/components/MathRenderer";
import "./globals.css";

const profileDescription =
  "An opening letter from Domi Jin on finding the words and finding his people, followed by a map of his writing, projects and interactive studies.";

// Canonical static export serves from the site root (/).
const basePath = process.env.NEXT_BASE_PATH ?? "";
const siteUrl = basePath === "" ? "https://domij.info/" : `https://domij.info${basePath}/`;

export const metadata: Metadata = {
  title: "Domi Jin | Research, projects and notes",
  description: profileDescription,
  icons: {
    icon: `${basePath}/images/favicon.ico`,
  },
  authors: [{ name: "Domi Jin (Dongming Jin)", url: "https://domij.info" }],
  keywords: [
    "Domi Jin",
    "Dongming Jin",
    "Collective Intelligence",
    "Human-AI Collaboration",
    "Organisational Intelligence",
    "Complex Adaptive Systems",
    "Decision Intelligence",
    "Human Potential",
    "AI and Society",
    "Open Learning Lab",
    "baby-AI",
    "Kin Domi"
  ],
  openGraph: {
    title: "Domi Jin | Research, projects and notes",
    description: profileDescription,
    url: siteUrl,
    siteName: "Domi Jin",
    images: [
      {
        url: "https://domij.info/images/Photo.JPG",
        width: 1777,
        height: 1777,
        alt: "Domi Jin"
      }
    ],
    locale: "en_GB",
    type: "profile"
  },
  twitter: {
    card: "summary_large_image",
    title: "Domi Jin | Research, projects and notes",
    description: profileDescription,
    creator: "@domij_info",
    images: ["https://domij.info/images/Photo.JPG"]
  },
  alternates: {
    canonical: siteUrl,
    types: {
      "application/atom+xml": "https://domij.info/feeds/all.atom.xml"
    }
  }
};

const jsonLdGraph = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Person",
      "@id": "https://domij.info/#domi-jin",
      "name": "Domi Jin",
      "alternateName": "Dongming Jin",
      "jobTitle": "Scientist, Builder, Founder",
      "description": profileDescription,
      "url": "https://domij.info/",
      "image": "https://domij.info/images/Photo.JPG",
      "alumniOf": {
        "@type": "CollegeOrUniversity",
        "name": "University of Texas at Arlington"
      },
      "knowsAbout": [
        "Collective Intelligence",
        "Human-AI Collaboration",
        "Organisational Intelligence",
        "Complex Adaptive Systems",
        "Decision Intelligence",
        "Human Potential",
        "AI and Society",
        "Computational Astrophysics",
        "Applied Machine Learning"
      ],
      "sameAs": [
        "https://www.linkedin.com/in/domijin",
        "https://github.com/domijin",
        "https://domijin.substack.com/",
        "https://medium.com/@domijin",
        "https://twitter.com/domij_info"
      ]
    },
    {
      "@type": "ProfilePage",
      "@id": `${siteUrl}#webpage`,
      "url": siteUrl,
      "name": "Domi Jin — Research, projects and notes",
      "description": profileDescription,
      "mainEntity": {
        "@id": "https://domij.info/#domi-jin"
      }
    }
  ]
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en-GB">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <link rel="llms-txt" href="https://domij.info/llms.txt" />
        <link rel="alternate" type="application/json" href="https://domij.info/agent-context.json" title="Agent Context Graph" />
        {/* LaTeX typesetting for the essays, served locally so the site renders
            without depending on a CDN (works offline). */}
        <link rel="stylesheet" href={`${basePath}/vendor/katex/katex.min.css`} />
        <script defer src={`${basePath}/vendor/katex/katex.min.js`} />
        <script defer src={`${basePath}/vendor/katex/contrib/auto-render.min.js`} />
        {/* GA4 — the same measurement ID the legacy archive already uses, so
            the pages that replaced it are not invisible to analytics. */}
        <script src={`${basePath}/ga-optout.js`} />
        <script async src="https://www.googletagmanager.com/gtag/js?id=G-MWRTXBB8DD" />
        <script
          dangerouslySetInnerHTML={{
            __html: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','G-MWRTXBB8DD');`,
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdGraph) }}
        />
      </head>
      <body className="antialiased bg-[#f8fafc] text-slate-800 selection:bg-[#1DAEDF]/20 selection:text-[#0c4a6e]">
        {children}
        <MathRenderer />
        <AmbientMusic />
        <AnalyticsLinkTracker />
      </body>
    </html>
  );
}
