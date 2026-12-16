// data/ の記事・テーマ・本から seed/seed.json を生成する。
// 使い方: node scripts/build-seed.mjs
// seed は「空のデータベース」にだけ適用される。公開後の更新は scripts/sync-remote.mjs で行う。
// 記事の date は並び順のためのもの(seed は公開日時を指定できず、適用した時刻が公開日になる)。
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { CATEGORIES, TAGS } from "../data/taxonomies.mjs";
import { posts, aboutPage, SITE } from "../data/posts.mjs";

// ---- 検証
const seen = new Set();
for (const p of posts) {
	if (seen.has(p.slug)) throw new Error(`slug重複: ${p.slug}`);
	seen.add(p.slug);
	if (!/^\d{4}-\d{2}-\d{2}$/.test(p.date)) throw new Error(`${p.slug}: 日付の形式 ${p.date}`);
	if (!CATEGORIES.some((c) => c.slug === p.category)) throw new Error(`${p.slug}: 未定義のカテゴリ ${p.category}`);
	for (const t of p.tags) if (!TAGS[t]) throw new Error(`${p.slug}: 未定義のタグ ${t}`);
}

/** 記事1本を EmDash の data に変換する(sync-remote.mjs と共通) */
export function postData(p) {
	return {
		title: p.title,
		excerpt: p.excerpt,
		content: p.content,
	};
}

export const seed = {
	$schema: "https://emdashcms.com/seed.schema.json",
	version: "1",
	meta: { name: SITE.name, description: SITE.tagline, author: SITE.author },
	settings: { title: SITE.name, tagline: SITE.tagline },
	collections: [
		{
			slug: "posts",
			label: "記事",
			labelSingular: "記事",
			urlPattern: "/posts/{slug}",
			supports: ["drafts", "revisions", "preview", "scheduling", "search", "seo"],
			fields: [
				{ slug: "title", label: "タイトル", type: "string", required: true, searchable: true },
				{ slug: "featured_image", label: "アイキャッチ", type: "image" },
				{ slug: "excerpt", label: "抜粋", type: "text", searchable: true },
				{ slug: "content", label: "本文", type: "portableText", searchable: true },
			],
		},
		{
			slug: "pages",
			label: "固定ページ",
			labelSingular: "固定ページ",
			urlPattern: "/pages/{slug}",
			supports: ["drafts", "revisions", "preview", "search", "seo"],
			fields: [
				{ slug: "title", label: "タイトル", type: "string", required: true, searchable: true },
				{ slug: "content", label: "本文", type: "portableText", searchable: true },
			],
		},
	],
	taxonomies: [
		{
			name: "category", label: "カテゴリ", labelSingular: "カテゴリ", hierarchical: true, collections: ["posts"],
			terms: CATEGORIES.map(({ slug, label }) => ({ slug, label })),
		},
		{
			name: "tag", label: "タグ", labelSingular: "タグ", hierarchical: false, collections: ["posts"],
			terms: Object.entries(TAGS).map(([slug, label]) => ({ slug, label })),
		},
	],
	bylines: [{ id: "byline-editorial", slug: "editorial", displayName: SITE.author }],
	menus: [
		{
			name: "primary",
			label: "メインメニュー",
			items: [
				{ type: "custom", label: "対応表", url: "/paint/mrcolor" },
				{ type: "custom", label: "まとめて変換", url: "/convert" },
				{ type: "custom", label: "規格色", url: "/standard" },
				{ type: "custom", label: "色から探す", url: "/color" },
				{ type: "custom", label: "読みもの", url: "/posts" },
				{ type: "custom", label: "このサイトについて", url: "/pages/about" },
			],
		},
	],
	widgetAreas: [
		{
			name: "sidebar",
			label: "サイドバー",
			description: "記事ページに表示",
			widgets: [
				{ type: "component", componentId: "core:search", title: "検索" },
				{ type: "component", componentId: "core:categories", title: "カテゴリ" },
				{ type: "component", componentId: "core:recent-posts", title: "新しい記事", props: { count: 5, showDate: false } },
			],
		},
		{
			name: "footer",
			label: "フッター",
			description: "フッターに表示",
			widgets: [
				{
					type: "content",
					title: "ご注意",
					content: [
						{
							_type: "block", _key: "f0", style: "normal",
							children: [{
								_type: "span", _key: "f1",
								text: "メーカーの公式情報ではありません。対応は目安です。大事なパーツに塗る前に、試し塗りで確かめてください。",
							}],
						},
					],
				},
			],
		},
	],
	content: {
		posts: posts.map((p) => ({
			id: `post-${p.slug}`,
			slug: p.slug,
			status: "published",
			data: postData(p),
			bylines: [{ byline: "byline-editorial" }],
			taxonomies: { category: [p.category], tag: p.tags },
		})),
		pages: [aboutPage],
	},
};

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
	writeFileSync(new URL("../seed/seed.json", import.meta.url), JSON.stringify(seed, null, "\t") + "\n");
	const chars = posts.map((p) => p.content.flatMap((b) => b.children.map((c) => c.text)).join("").length);
	console.log(`seed/seed.json を生成: 記事${posts.length}本(本文 平均${Math.round(chars.reduce((a, b) => a + b) / chars.length)}字・最短${Math.min(...chars)}字)`);
}
