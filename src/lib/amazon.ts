import type { Paint } from "./paints";
import { labelOf } from "./paints";

/** Amazonアソシエイトのトラッキングid */
export const AMAZON_TAG = "thiery-puramo-22"; // プラモ系5サイト共通(2026-11-25〜)。それまでは共通タグ hitomi0303-22

export function amazonSearchUrl(query: string) {
	return `https://www.amazon.co.jp/s?k=${encodeURIComponent(query)}&tag=${AMAZON_TAG}`;
}

export interface AmazonLink {
	label: string;
	url: string;
}

/** 検索語に使う色名: 「ホワイト(白)」のような括弧の補足と、番号の重複を外す */
const cleanName = (p: Paint) =>
	p.name
		.replace(/[((][^))]*[))]/g, "")
		.replace(p.n, "")
		.trim();

/** 塗料の種類ごとの検索語(ブランド名+種類+番号+色名) */
function queries(p: Paint): Array<{ query: string; kind: string }> {
	const name = cleanName(p);
	if (p.b === "mrcolor") return [{ query: `Mr.カラー ${p.n} ${name}`, kind: "" }];
	if (p.b === "hobby") return [{ query: `水性ホビーカラー ${p.n} ${name}`, kind: "" }];
	if (p.b === "gaia") return [{ query: `ガイアカラー ${p.n} ${name}`, kind: "" }];
	// タミヤは種類で商品が分かれる
	if (p.line === "LP") return [{ query: `タミヤ ラッカー塗料 ${p.n} ${name}`, kind: "" }];
	if (p.line === "TS") return [{ query: `タミヤスプレー ${p.n} ${name}`, kind: "" }];
	if (p.line === "AS") return [{ query: `タミヤ エアーモデルスプレー ${p.n} ${name}`, kind: "" }];
	const out: Array<{ query: string; kind: string }> = [];
	if (p.types.includes("アクリル")) out.push({ query: `タミヤカラー アクリル ${p.n} ${name}`, kind: "アクリル" });
	if (p.types.includes("エナメル")) out.push({ query: `タミヤカラー エナメル ${p.n} ${name}`, kind: "エナメル" });
	return out.length ? out : [{ query: `タミヤカラー ${p.n} ${name}`, kind: "" }];
}

/** 色ごとのページのAmazonリンク: この色(種類ごと)と、対応する他社の色(各社1つまで) */
export function amazonForPaint(p: Paint, index: Map<string, Paint>): { primary: AmazonLink; links: AmazonLink[] } {
	const own = queries(p).map(({ query, kind }) => ({
		label: `${labelOf(p.b)} ${p.n}${kind ? `(${kind})` : ""}をAmazonで探す`,
		url: amazonSearchUrl(query),
	}));
	const seen = new Set<string>([p.b]);
	const subs: AmazonLink[] = [];
	for (const m of p.match ?? []) {
		if (seen.has(m.b)) continue;
		const q = index.get(`${m.b}:${m.n}`);
		if (!q || q.status === "廃番") continue;
		seen.add(m.b);
		subs.push({ label: `対応する${labelOf(q.b)} ${q.n}`, url: amazonSearchUrl(queries(q)[0].query) });
	}
	return { primary: own[0], links: [...own.slice(1), ...subs] };
}

/** 本文の文字列から色番号を拾う(Mr.カラー C、水性ホビー H、タミヤ X/XF/LP/TS/AS、ガイアは「ガイア」の直後の3桁だけ) */
const NO_RE = /(?<![A-Za-z0-9-])(XF-\d+|X-\d+|LP-\d+|TS-\d+|AS-\d+|C\d+|H\d+)(?![A-Za-z0-9])|ガイア(?:カラー|ノーツ)?\s*(\d{3})(?!\d)/g;

/** 記事のAmazonリンク: 本文に出てきた現行の色を、出てきた順に最大 max 色 */
export function amazonForPost(text: string, index: Map<string, Paint>, max = 6): AmazonLink[] {
	const out: AmazonLink[] = [];
	const seen = new Set<string>();
	for (const m of text.matchAll(NO_RE)) {
		const key = m[2]
			? `gaia:${m[2]}`
			: m[1].startsWith("C")
				? `mrcolor:${m[1]}`
				: m[1].startsWith("H")
					? `hobby:${m[1]}`
					: `tamiya:${m[1]}`;
		if (seen.has(key)) continue;
		seen.add(key);
		const p = index.get(key);
		if (!p || p.status === "廃番") continue;
		out.push({ label: `${labelOf(p.b)} ${p.n} ${cleanName(p) || p.name}`, url: amazonSearchUrl(queries(p)[0].query) });
		if (out.length >= max) break;
	}
	return out;
}

/** 特定の色が出てこない記事用: 塗料の種類ごとの検索 */
export const AMAZON_BRAND_LINKS: AmazonLink[] = [
	{ label: "Mr.カラー", url: amazonSearchUrl("GSIクレオス Mr.カラー") },
	{ label: "水性ホビーカラー", url: amazonSearchUrl("GSIクレオス 水性ホビーカラー") },
	{ label: "タミヤカラー アクリル", url: amazonSearchUrl("タミヤカラー アクリル塗料") },
	{ label: "タミヤカラー エナメル", url: amazonSearchUrl("タミヤカラー エナメル塗料") },
	{ label: "ガイアカラー", url: amazonSearchUrl("ガイアノーツ ガイアカラー") },
];
