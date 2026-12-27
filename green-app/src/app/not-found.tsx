import type { Metadata } from "next";

const basePath = process.env.NEXT_BASE_PATH ?? "";

const notFoundTitle = "404: Page not found | Domi Jin";
const notFoundDescription =
  "The link you followed does not match a page on domij.info.";

// Next.js automatically injects <meta name="robots" content="noindex" /> for
// not-found routes, so we omit `robots` here to avoid emitting a duplicate tag.
export const metadata: Metadata = {
  title: notFoundTitle,
  description: notFoundDescription,
  alternates: {
    canonical: null,
  },
  openGraph: {
    title: notFoundTitle,
    description: notFoundDescription,
    siteName: "Domi Jin",
    locale: "en_GB",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: notFoundTitle,
    description: notFoundDescription,
  },
};

const NAV_LINKS = [
  {
    label: "Home",
    href: `${basePath}/`,
    note: "Opening letter and map of work",
  },
  {
    label: "Archive",
    href: `${basePath}/archive/`,
    note: "Searchable index of essays, projects and studies",
  },
  {
    label: "Projects",
    href: `${basePath}/projects/`,
    note: "Interactive tools, prototypes and research code",
  },
  {
    label: "Writing",
    href: `${basePath}/articles/`,
    note: "Complete essays and technical notes",
  },
] as const;

export default function NotFound() {
  return (
    <main className="min-h-screen bg-[#f8fafc] text-[#0f172a] flex flex-col justify-between px-6 py-10 sm:px-10">
      <header className="w-full max-w-2xl mx-auto">
        <a
          href={`${basePath}/`}
          className="inline-block text-sm font-medium text-[#0369a1] hover:text-[#0c4a6e] transition-colors"
        >
          Domi Jin
        </a>
      </header>

      <section
        aria-labelledby="not-found-heading"
        className="w-full max-w-2xl mx-auto my-12 rounded-2xl border border-slate-200/90 bg-white p-8 sm:p-10 shadow-xs"
      >
        <p className="text-xs font-mono uppercase tracking-[0.16em] text-[#0369a1]">
          Error 404
        </p>
        <h1
          id="not-found-heading"
          className="mt-3 text-3xl sm:text-4xl font-normal tracking-tight text-[#0f172a]"
          style={{ fontFamily: 'Georgia, "Songti SC", serif' }}
        >
          404 — Page not found
        </h1>
        <p className="mt-4 text-base leading-relaxed text-slate-600">
          The link you followed doesn’t match a page here. Older notes and
          slides have sometimes moved into the archive or dissertation PDF.
        </p>

        <nav aria-label="Where to go next" className="mt-8">
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {NAV_LINKS.map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  className="group block rounded-xl border border-slate-200 bg-[#f8fafc] px-4 py-3.5 transition-colors hover:border-[#1DAEDF] hover:bg-sky-50/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0369a1]"
                >
                  <span className="flex items-center justify-between text-sm font-medium text-[#0369a1] group-hover:text-[#0c4a6e]">
                    {item.label}
                    <span
                      aria-hidden="true"
                      className="text-[#1DAEDF] transition-transform group-hover:translate-x-0.5"
                    >
                      →
                    </span>
                  </span>
                  <span className="mt-1 block text-xs leading-snug text-slate-600">
                    {item.note}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </section>

      <footer className="w-full max-w-2xl mx-auto text-xs text-slate-500">
        domij.info
      </footer>
    </main>
  );
}
