import { env } from "cloudflare:workers";

export type BrandSlug = "mrcolor" | "hobby" | "tamiya" | "gaia";
export type Why = "official" | "standard" | "name";

export interface Match {
	b: BrandSlug;
	n: string;
	why: Why;
	note: string;
}

export interface Paint {
	b: BrandSlug;
	n: string;
	name: string;
	finish: string;
	types: string[];
	/** タミヤの種類(LP / X / XF / TS / AS) */
	line?: string;
	/** ガイアカラーのシリーズ */
	series?: string;
	std?: string;
	stds?: string[];
	status: "現行" | "廃番" | "不明";
	src?: string;
	fam: string;
	match?: Match[];
}

export interface PaintData {
	updated: string;
	counts: Record<BrandSlug, number>;
	sources: Record<BrandSlug, Array<{ url: string; title: string }>>;
	paints: Paint[];
}

export const BRANDS: Array<{ slug: BrandSlug; label: string; full: string; maker: string; lead: string; about: string[] }> = [
	{
		slug: "mrcolor",
		label: "Mr.カラー",
		full: "Mr.カラー(GSIクレオス)",
		maker: "GSIクレオス",
		lead: "ガンプラの説明書で指定されることの多いラッカー塗料",
		about: [
			"GSIクレオス(Mr.ホビー)のラッカー系塗料です。番号はC1のようにCを付けて書かれることが多く、このサイトでもCを付けた形で載せています。検索では数字だけでも探せます。",
			"同じ会社の水性ホビーカラー(H番号)とは番号の付け方が別です。たとえば同じ「つや消しブラック」でも番号は一致しません。",
		],
	},
	{
		slug: "hobby",
		label: "水性ホビーカラー",
		full: "水性ホビーカラー(GSIクレオス)",
		maker: "GSIクレオス",
		lead: "においが少なく、室内で使いやすい水性塗料",
		about: [
			"GSIクレオスの水性塗料です。番号はH1のようにHを付けて書きます。",
			"Mr.カラーの色見本には、近い水性ホビーカラーの番号がメーカーの手で書かれています。このサイトではそれを「公式」の対応として載せています。",
		],
	},
	{
		slug: "tamiya",
		label: "タミヤ",
		full: "タミヤカラー(タミヤ)",
		maker: "タミヤ",
		lead: "ラッカー(LP)、アクリル・エナメル(X/XF)、スプレー(TS/AS)",
		about: [
			"タミヤの塗料は種類ごとに番号の頭が違います。LPはラッカー、Xは光沢・XFはつや消しのアクリル(エナメルにも同じ番号があります)、TSは缶スプレー、ASは飛行機用のエアーモデルスプレーです。",
			"タミヤは自社の塗料どうしの互換表を公開しています。このサイトでは、その表にある組み合わせを「公式」の対応として載せています。",
		],
	},
	{
		slug: "gaia",
		label: "ガイアカラー",
		full: "ガイアカラー(ガイアノーツ)",
		maker: "ガイアノーツ",
		lead: "発色の良さで選ばれるラッカー塗料",
		about: [
			"ガイアノーツのラッカー塗料です。番号は001のような3桁が基本です。検索では先頭の0を省いても探せます。",
			"ガイアカラーと他社の色の対応は、メーカーからは公開されていません。このサイトでは、同じ規格色の番号を名乗る色と、名前とつやが同じ基本色だけをつないでいます。",
		],
	},
];
export const brandOf = (slug: string) => BRANDS.find((b) => b.slug === slug);
export const labelOf = (slug: string) => brandOf(slug)?.label ?? slug;

export const WHY: Record<Why, { label: string; short: string; note: string }> = {
	official: { label: "公式の対応", short: "公式", note: "メーカーが色見本や互換表で示している対応です。" },
	standard: { label: "同じ規格色", short: "規格色", note: "色名に同じ規格の番号(RLM・FSなど)を持つ色です。規格は同じでも、メーカーによって解釈の差が出ることがあります。" },
	name: { label: "同じ名前の基本色", short: "名前", note: "名前とつやが同じ基本色です。いちばん弱い目安なので、色見本でも確かめてください。" },
};

export const FAMILIES: Array<{ slug: string; label: string; dot: string; note: string }> = [
	{ slug: "white", label: "白", dot: "#F5F3EE", note: "白は下地の色を拾いやすい色です。純白に近いものと、わずかに黄みやグレーみを持たせたものがあります。" },
	{ slug: "gray", label: "グレー", dot: "#8E9296", note: "ガンプラの関節や、飛行機・艦船の基本色に多い系統です。同じ名前でも青み・茶色みの方向がメーカーで違います。" },
	{ slug: "black", label: "黒", dot: "#1E1E20", note: "光沢・半光沢・つや消しで印象が大きく変わります。置き換えるときは、色よりつやをそろえることを優先してください。" },
	{ slug: "red", label: "赤", dot: "#B8262E", note: "朱色寄りの赤から、ワインのような暗い赤まで含みます。" },
	{ slug: "pink", label: "ピンク", dot: "#EC8FB0", note: "キャラクターモデルで使うことの多い系統です。" },
	{ slug: "orange", label: "オレンジ", dot: "#E87A2C", note: "黄みの強いものと赤みの強いものがあります。" },
	{ slug: "yellow", label: "黄", dot: "#F0C419", note: "ドイツ戦車のダークイエローのように、黄土色に近い色もこの系統に入ります。" },
	{ slug: "brown", label: "茶・砂", dot: "#7A5232", note: "木部、革、砂漠迷彩、甲板の色などが入ります。" },
	{ slug: "skin", label: "肌・ベージュ", dot: "#E8C4A2", note: "フィギュアの肌に使う色です。" },
	{ slug: "green", label: "緑", dot: "#4D7A3A", note: "戦車や軍用機の暗い緑から、明るい黄緑まで含みます。" },
	{ slug: "blue", label: "青", dot: "#2F5E9E", note: "ガンダムの青のような鮮やかな青から、艦船の紺まで含みます。" },
	{ slug: "purple", label: "紫", dot: "#6F4B91", note: "収録数の少ない系統です。" },
	{ slug: "metal", label: "メタリック", dot: "#B9BCC0", note: "シルバー・ゴールド・銅などです。粒子の細かさや下地で仕上がりが変わるので、名前が同じでも同じ見え方になるとは限りません。" },
	{ slug: "clear", label: "クリアー", dot: "#D8E6EE", note: "透明な塗料です。色つきのクリアーは、下地の色と重ねる回数で見え方が変わります。" },
	{ slug: "other", label: "その他", dot: "#C9C3B8", note: "色名から系統を決められなかった色です。" },
];
export const familyOf = (slug: string) => FAMILIES.find((f) => f.slug === slug);

let cache: PaintData | null = null;

/** public/data/paints.json を、Workerのバンドルに含めずに静的アセットから読む */
export async function loadPaints(origin: string): Promise<PaintData> {
	if (cache) return cache;
	const assets = (env as unknown as { ASSETS?: { fetch: (r: Request) => Promise<Response> } }).ASSETS;
	const url = new URL("/data/paints.json", origin);
	const res = assets ? await assets.fetch(new Request(url)) : await fetch(url);
	if (!res.ok) throw new Error(`paints.json: ${res.status}`);
	cache = (await res.json()) as PaintData;
	return cache;
}

export const paintUrl = (b: string, n: string) => `/paint/${b}/${encodeURIComponent(n)}`;

/** 入力のゆれを番号へ寄せる。ブランドがわかれば省略された頭の文字も補う */
export function normalizeNo(s: string, b?: string) {
	let v = s.normalize("NFKC").trim().toUpperCase().replace(/\s/g, "");
	if (b === "mrcolor" && /^\d+$/.test(v)) v = `C${v}`;
	if (b === "hobby" && /^\d+$/.test(v)) v = `H${v}`;
	if (b === "gaia" && /^\d+$/.test(v)) v = v.padStart(3, "0");
	if (b === "mrcolor" || b === "hobby") v = v.replace(/^([CH])-/, "$1");
	if (b === "tamiya") v = v.replace(/^(LP|XF|X|TS|AS)-?(\d+)$/, "$1-$2");
	return v;
}

export type Index = Map<string, Paint>;
export const indexOf = (paints: Paint[]): Index => new Map(paints.map((p) => [`${p.b}:${p.n}`, p]));

/** 表示用の名前(番号 + 色名) */
export const titleOf = (p: Paint) => `${labelOf(p.b)} ${p.n} ${p.name}`;
