import type { Metadata } from "next";
import CatalogueArchive from "@/components/CatalogueArchive";
import "@/components/opening.css";
import "./archive.css";

export const metadata: Metadata = {
  title: "Searchable archive | Domi Jin",
  description:
    "Every page, essay, project and study on this site, searchable by territory, kind and stage.",
  alternates: {
    canonical: "https://domij.info/archive/",
    languages: { "en-GB": "https://domij.info/archive/" },
  },
  robots: { index: false, follow: true },
  openGraph: {
    title: "Searchable archive | Domi Jin",
    description:
      "Every page, essay, project and study on this site, searchable by territory, kind and stage.",
    url: "https://domij.info/archive/",
    type: "website",
    locale: "en_GB",
  },
};

export default function ArchivePage() {
  return (
    <main className="opening archivePage">
      <CatalogueArchive />
    </main>
  );
}
