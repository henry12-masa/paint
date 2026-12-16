import type { APIRoute } from "astro";
import { BRANDS, FAMILIES, loadPaints, paintUrl } from "../lib/paints";

// EmDash のサイトマップに入らない対応表のページ
export const GET: APIRoute = async ({ url }) => {
	const data = await loadPaints(url.origin);
	const fams = new Set(data.paints.map((p) => p.fam));
	const paths = [
		"/",
		"/convert",
		"/color",
		"/standard",
		...FAMILIES.filter((f) => fams.has(f.slug)).map((f) => `/color/${f.slug}`),
		...BRANDS.map((b) => `/paint/${b.slug}`),
		...data.paints.map((p) => paintUrl(p.b, p.n)),
	];
	const body =
		`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
		paths.map((p) => `  <url><loc>${url.origin}${p}</loc><lastmod>${data.updated}</lastmod></url>`).join("\n") +
		`\n</urlset>\n`;
	return new Response(body, {
		headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" },
	});
};
