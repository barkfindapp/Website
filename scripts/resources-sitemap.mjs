// Adds the resources section's published URLs to dist/sitemap.xml.
//
// Runs after `vite build` (which copies public/sitemap.xml into dist/) and
// reads the page list written by scripts/build-resources.mjs, so the sitemap
// lists exactly the pages this build published: a piece moved back to
// needs_edit drops out of the sitemap on the next build along with its page.
// public/sitemap.xml itself is left untouched.
//
// Also writes dist/llms.txt: a plain-text pointer for AI tools to the Discover
// hub, the town guides and the method page, from the same published list.

import { readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const SITE_URL = "https://www.barkfind.com";
const SITEMAP = join(ROOT, "dist", "sitemap.xml");
const RESOURCES = join(ROOT, "src", "data", "generated", "resources.json");

async function run() {
  if (!existsSync(SITEMAP)) throw new Error("dist/sitemap.xml not found. Run `vite build` first.");
  if (!existsSync(RESOURCES)) throw new Error("resources.json not found. Run scripts/build-resources.mjs first.");

  const { pages, guides = [], news = [], today } = JSON.parse(await readFile(RESOURCES, "utf8"));
  const lastmod = today || new Date().toISOString().slice(0, 10);

  // Pages sitemap: the static base (public/sitemap.xml, copied into dist) plus the
  // resources section's published pages. Written to its own file; dist/sitemap.xml
  // becomes a sitemap index below.
  const xml = await readFile(SITEMAP, "utf8");
  const entries = pages
    .map(
      (p) => `  <url>
    <loc>${SITE_URL}${p.path}</loc>
    <lastmod>${p.lastmod}</lastmod>
    <changefreq>${p.changefreq}</changefreq>
    <priority>${p.priority}</priority>
  </url>`
    )
    .join("\n");
  await writeFile(join(ROOT, "dist", "sitemap-pages.xml"), xml.replace(/\s*<\/urlset>\s*$/, `\n${entries}\n</urlset>\n`));

  // Venue pages sitemap, chunked at 45k URLs per file (the spec limit is 50k).
  const PLACES = join(ROOT, "src", "data", "generated", "places.json");
  const places = existsSync(PLACES) ? JSON.parse(await readFile(PLACES, "utf8")) : [];
  const CHUNK = 45000;
  const placeFiles = [];
  for (let i = 0; i < places.length; i += CHUNK) {
    const body = places
      .slice(i, i + CHUNK)
      .map((p) => `  <url>\n    <loc>${SITE_URL}/place/${p.slug}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.5</priority>\n  </url>`)
      .join("\n");
    const file = `sitemap-places-${placeFiles.length + 1}.xml`;
    await writeFile(join(ROOT, "dist", file), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`);
    placeFiles.push(file);
  }

  // dist/sitemap.xml (what robots.txt points at) becomes a sitemap index.
  const indexEntries = ["sitemap-pages.xml", ...placeFiles]
    .map((f) => `  <sitemap>\n    <loc>${SITE_URL}/${f}</loc>\n    <lastmod>${lastmod}</lastmod>\n  </sitemap>`)
    .join("\n");
  await writeFile(SITEMAP, `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${indexEntries}\n</sitemapindex>\n`);
  console.log(`resources: sitemap index -> ${pages.length} page URL(s) + ${places.length} venue URL(s) in ${placeFiles.length} file(s)`);

  // Capture the clean HTML shell for the venue-page SSR function BEFORE prerender
  // overwrites dist/index.html with the rendered homepage.
  const shell = join(ROOT, "dist", "index.html");
  if (existsSync(shell)) {
    await writeFile(join(ROOT, "src", "data", "generated", "page-template.html"), await readFile(shell, "utf8"));
  }

  const has = (path) => pages.some((p) => p.path === path);
  const line = (title, path, note) => `- [${title}](${SITE_URL}${path})${note ? `: ${note}` : ""}`;
  const llms = [
    "# BarkFind",
    "",
    "> BarkFind is a UK app for finding dog-friendly places: cafes, pubs, parks, beaches and more, with each venue's own dog policy and the local council's dog rules. The website's Discover section has free town guides, news and events.",
    "",
    "## Discover",
    "",
    line("Discover", "/discover", "dog-friendly town guides, news and events from BarkFind"),
    ...(has("/dog-friendly") ? [line("Dog-friendly town guides", "/dog-friendly", "every published town guide, grouped by county")] : []),
    ...(has("/dog-friendly/how-guides-are-made") ? [line("How our town guides are made", "/dog-friendly/how-guides-are-made", "sources, checks and how to report a mistake")] : []),
    "",
    "## For reactive dogs",
    "",
    line("Dog-friendly places for reactive dogs", "/reactive-dogs", "finding places that suit a reactive dog, not just tolerate one: space, quiet corners, sightlines and room away from other dogs"),
    ...(guides.length ? ["", "## Town guides", "", ...guides.map((g) => line(g.title, `/dog-friendly/${g.slug}`, g.description || g.summary))] : []),
    ...(news.length ? ["", "## News", "", ...news.map((n) => line(n.title, `/news/${n.slug}`, n.summary))] : []),
    "",
    "## About",
    "",
    line("BarkFind", "/", "the app"),
    line("Support", "/support"),
    line("Privacy policy", "/privacy"),
    "",
  ].join("\n");
  await writeFile(join(ROOT, "dist", "llms.txt"), llms);
  console.log(`resources: wrote dist/llms.txt (${guides.length} guide(s))`);
}

run().catch((err) => {
  console.error("resources sitemap failed:", err?.message || err);
  process.exit(1);
});
