// Node's ESM resolver does not try TypeScript extensions for a relative
// import without one, but the site's own source files use that style (they
// are compiled by the Next.js toolchain, not by Node). This hook makes the
// same specifiers resolve when a script under /scripts reads a .ts module
// directly, so the catalogue has a single source and no second copy.
export async function resolve(specifier, context, nextResolve) {
  if (/^\.{1,2}\//.test(specifier) && !/\.[cm]?[jt]sx?$/.test(specifier)) {
    for (const ext of [".ts", ".tsx", ".js", ".mjs"]) {
      try {
        return await nextResolve(specifier + ext, context);
      } catch {
        // try the next extension
      }
    }
  }
  return nextResolve(specifier, context);
}
