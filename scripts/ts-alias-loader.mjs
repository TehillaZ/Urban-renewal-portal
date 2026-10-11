// Lets Node run app modules that use the "@/..." path alias (tsconfig "paths") — for scripts that import
// lib/ code directly, like generate-seed.mts. Register it before importing those modules.
export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith("@/")) {
    return nextResolve(new URL(`../${specifier.slice(2)}.ts`, import.meta.url).href, context);
  }
  return nextResolve(specifier, context);
}
