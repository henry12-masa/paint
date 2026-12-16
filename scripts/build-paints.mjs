// data/sources/ の公式色データから public/data/paints.json を作る。
// 使い方: node scripts/build-paints.mjs
//
// 対応は根拠の強さで3段階に分ける。推測の「近い色」は作らない。
//   official : メーカーが公式に示した対応(Mr.カラー→水性ホビーカラーの近似色、タミヤの互換表)
//   standard : 色名に同じ規格の番号を持つ色どうし(RLM74、FS36375 など)
//   name     : 同じ名前・同じつやの基本色どうし(目安)
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const src = (f) => new URL(`../data/sources/${f}`, import.meta.url);
const json = (f) => (existsSync(src(f)) ? JSON.parse(readFileSync(src(f), "utf8")) : null);

const nfkc = (s) => String(s ?? "").normalize("NFKC").trim();
const paints = [];
const key = (b, n) => `${b}:${n}`;
const byKey = new Map();
function add(p) {
	const k = key(p.b, p.n);
	if (byKey.has(k)) {
		// 同じ番号が2回出たら(アクリルとエナメルの同番号など)種類だけ足す
		const old = byKey.get(k);
		for (const t of p.types) if (!old.types.includes(t)) old.types.push(t);
		return old;
	}
	paints.push(p);
	byKey.set(k, p);
	return p;
}

// ---- 番号の書き方をそろえる
const normGsiC = (s) => { const v = nfkc(s).toUpperCase().replace(/\s|-/g, ""); return /^\d+$/.test(v) ? `C${v}` : v; };
const normGsiH = (s) => { const v = nfkc(s).toUpperCase().replace(/\s|-/g, ""); return /^\d+$/.test(v) ? `H${v}` : v; };
const normTamiya = (s) => nfkc(s).toUpperCase().replace(/\s/g, "").replace(/^(LP|XF|X|TS|AS)-?(\d+)$/, "$1-$2");
const normGaia = (s) => { const v = nfkc(s).toUpperCase().replace(/\s/g, ""); return /^\d+$/.test(v) ? v.padStart(3, "0") : v; };

const finishOf = (s) => nfkc(s) || "不明";
const statusOf = (s) => (["現行", "廃番"].includes(nfkc(s)) ? nfkc(s) : "不明");

// ---- 読み込み
const gsiC = json("gsi-mrcolor.json");
const gsiH = json("gsi-hobby.json");
const tamiya = json("tamiya-paints.json");
const tamiyaCompat = json("tamiya-compat.json");
const gaia = json("gaia-color.json");

const official = []; // [keyA, keyB, note]

for (const r of gsiC?.items ?? []) {
	const p = add({ b: "mrcolor", n: normGsiC(r.no), name: nfkc(r.name), finish: finishOf(r.finish), types: ["ラッカー"], std: r.standard ? nfkc(r.standard) : null, status: statusOf(r.status), src: r.source });
	for (const x of r.near ?? []) if (x.brand === "hobby") official.push([key("mrcolor", p.n), key("hobby", normGsiH(x.no)), "Mr.カラーの色見本に載っている水性ホビーカラーの近似色"]);
}
for (const r of gsiH?.items ?? []) {
	const p = add({ b: "hobby", n: normGsiH(r.no), name: nfkc(r.name), finish: finishOf(r.finish), types: ["水性"], std: r.standard ? nfkc(r.standard) : null, status: statusOf(r.status), src: r.source });
	for (const x of r.near ?? []) if (x.brand === "mrcolor") official.push([key("hobby", p.n), key("mrcolor", normGsiC(x.no)), "GSIクレオスの公式情報に載っているMr.カラーの近似色"]);
}
for (const r of tamiya?.items ?? []) {
	const types = r.types ?? (r.type ? [nfkc(r.type)] : []);
	add({ b: "tamiya", n: normTamiya(r.no), line: nfkc(r.line), name: nfkc(r.name), finish: finishOf(r.finish), types, std: r.standard ? nfkc(r.standard) : null, status: statusOf(r.status), src: r.source });
}
for (const row of tamiyaCompat?.rows ?? []) {
	const nos = ["LP", "X", "TS", "AS"].map((c) => row[c]).filter(Boolean).map(normTamiya);
	for (let i = 0; i < nos.length; i++)
		for (let j = i + 1; j < nos.length; j++)
			official.push([key("tamiya", nos[i]), key("tamiya", nos[j]), row.uncertain ? "タミヤ公式の互換表(読み取りに不確かさあり)" : "タミヤ公式の互換表"]);
}
for (const r of gaia?.items ?? []) {
	// セット専用で単品の番号がない色と、「リアルフィールカラー001」のように品番の形でない廃番色は載せない
	if (!r.no || !/^[A-Za-z]*-?\d+[A-Za-z]?$/.test(nfkc(r.no))) continue;
	add({ b: "gaia", n: normGaia(r.no), series: nfkc(r.series), name: nfkc(r.name), finish: finishOf(r.finish), types: ["ラッカー"], std: r.standard ? nfkc(r.standard) : null, status: statusOf(r.status), src: r.source });
	for (const x of r.near ?? []) {
		const b = x.brand;
		const n = b === "mrcolor" ? normGsiC(x.no) : b === "hobby" ? normGsiH(x.no) : b === "tamiya" ? normTamiya(x.no) : null;
		if (n) official.push([key("gaia", normGaia(r.no)), key(b, n), "ガイアノーツの公式情報に載っている対応"]);
	}
}

// ---- 色の系統(色名から。日本語の色名は後ろの語が中心なので、最後に現れた語で決める)
const FAM_WORDS = [
	["white", ["ホワイト", "白", "アイボリー", "あいぼりー"]],
	["black", ["ブラック", "黒", "シュバルツ", "濡烏"]],
	["gray", ["グレー", "グレイ", "灰", "ニュートラル", "グラウ", "ねずみ", "あっしゅ", "軍艦色", "工廠標準色", "外舷"]],
	["red", ["レッド", "赤", "朱", "マルーン", "まるーん", "ワイン", "クリムゾン", "ルビー", "紅", "緋", "カーマイン", "スカーレット", "ボルドー", "小豆", "ヴァーミリオン"]],
	["pink", ["ピンク", "ぴんく", "桜", "サクラ", "マゼンタ", "チューリップ", "鴇"]],
	["orange", ["オレンジ", "おれんじ", "橙"]],
	["yellow", ["イエロー", "黄", "レモン", "れもん", "ミモザ", "クリーム", "クロメイト"]],
	["brown", ["ブラウン", "ブラオン", "茶", "タン", "サンド", "デザート", "ウッド", "レザー", "土", "カーキ", "アース", "ストーン", "マホガニー", "ヘンプ", "ブロンド", "亜麻", "栗毛", "アンバー", "ココア", "リノリウム", "ぶどう色"]],
	["skin", ["肌", "フレッシュ", "ベージュ"]],
	["green", ["グリーン", "グリュン", "緑", "みどり", "オリーブ", "草", "ミント", "モス", "松葉", "よもぎ", "クローバー", "OD色"]],
	["blue", ["ブルー", "ブラウ", "青", "藍", "ネイビー", "コバルト", "紺", "スカイ", "シアン", "インディ", "ターコイズ", "空", "浅葱", "みず", "蒼"]],
	["purple", ["パープル", "紫", "すみれ", "バイオレット", "ラベンダー", "ライラック"]],
];
const METAL = ["シルバー", "ゴールド", "メタル", "メタリック", "銅", "カッパー", "ブロンズ", "アイアン", "鉄", "チタン", "アルミ", "ステンレス", "クローム", "メッキ", "真鍮", "ガンメタ", "銀", "金"];
function familyOf(p) {
	const name = p.name;
	if (/クリア/.test(name) || p.finish === "クリアー") return "clear";
	if (p.finish === "メタリック" || METAL.some((w) => name.includes(w))) return "metal";
	let best = null, at = -1;
	for (const [fam, words] of FAM_WORDS)
		for (const w of words) {
			const i = name.lastIndexOf(w);
			if (i >= 0 && i + w.length > at) { at = i + w.length; best = fam; }
		}
	return best ?? "other";
}
for (const p of paints) p.fam = familyOf(p);

// ---- 規格色の番号を色名からも拾う(ソースの standard が空でも)
// BSは「BS381C/641」と、3桁だけの「BS641」(BS381Cの番号)を同じ形にそろえる
const STD_RE = [/RLM\s?-?\s?(\d{2,3})/i, /FS\s?-?\s?(\d{5})/i, /RAL\s?-?\s?(\d{4})/i, /BS\s?(?:381C\s?\/\s?)?(\d{3})(?![\dB])/i, /BS\s?4800\s?\/\s?(\d{2}[A-Z]\d{2})/i];
const STD_PREFIX = ["RLM", "FS", "RAL", "BS381C-", "BS4800-"];
function stdCodes(p) {
	const out = new Set();
	for (const s of [p.std, p.name]) {
		if (!s) continue;
		STD_RE.forEach((re, i) => {
			const g = new RegExp(re.source, "gi");
			for (const m of s.matchAll(g)) out.add(`${STD_PREFIX[i]}${m[1]}`);
		});
	}
	return [...out];
}
for (const p of paints) {
	p.stds = stdCodes(p);
	if (!p.stds.length) delete p.stds;
}

// ---- 対応をつくる
const link = (a, b, why, note) => {
	const pa = byKey.get(a), pb = byKey.get(b);
	if (!pa || !pb || pa === pb) return false;
	for (const [x, y] of [[pa, pb], [pb, pa]]) {
		x.match ??= [];
		const hit = x.match.find((m) => m.b === y.b && m.n === y.n);
		if (hit) { if (rank(why) < rank(hit.why)) Object.assign(hit, { why, note }); continue; }
		x.match.push({ b: y.b, n: y.n, why, note });
	}
	return true;
};
const rank = (w) => ({ official: 0, standard: 1, name: 2 })[w];

const missing = [];
for (const [a, b, note] of official) if (!link(a, b, "official", note)) missing.push(`${a} ⇔ ${b}`);

// 規格色: 同じ規格番号を持つ色どうし(つや消しどうし・光沢どうしにはこだわらない)
const byStd = new Map();
for (const p of paints) for (const s of p.stds ?? []) byStd.set(s, [...(byStd.get(s) ?? []), p]);
for (const [s, list] of byStd)
	for (let i = 0; i < list.length; i++)
		for (let j = i + 1; j < list.length; j++)
			if (list[i].b !== list[j].b || list[i].line !== list[j].line) link(key(list[i].b, list[i].n), key(list[j].b, list[j].n), "standard", `どちらも${s}`);

// 同じ名前: 名前とつやが同じで、メーカーが違う基本色だけ
const BASIC = new Set(["ホワイト", "ブラック", "レッド", "ブルー", "イエロー", "グリーン", "オレンジ", "ピンク", "パープル", "ブラウン", "シルバー", "ゴールド", "クリアー", "クリアーレッド", "クリアーブルー", "クリアーイエロー", "クリアーグリーン", "クリアーオレンジ", "フラットブラック", "フラットホワイト", "ガンメタル", "メタルブラック", "カッパー", "ダークグレー", "ライトグレー", "ニュートラルグレー", "ミディアムブルー", "ダークイエロー", "セミグロスブラック", "フラットアルミ", "クロームシルバー", "チタンシルバー", "レッドブラウン", "ジャーマングレー", "オリーブドラブ", "オリーブグリーン", "スカイブルー", "コバルトブルー", "ライトブルー", "ダークグリーン", "ダークブルー", "ダークブラウン", "サンドイエロー", "デッキタン", "ハルレッド", "ニュートラルグレー", "ミッドナイトブルー", "インディブルー", "ブラックグリーン"]);
// 「ホワイト(白)」の(白)のような読みかえは外す。「ダークグリーン(2)」の(2)は別の色を表すので残す
// 「つや消し」と「フラット」、「半光沢」と「セミグロス」は同じ意味の言い換えなので、そろえてから比べる
const nameKey = (s) => nfkc(s).replace(/\([^)\d]*\)/g, "").replace(/[\s・]/g, "").replace(/クリア(?!ー)/g, "クリアー").replace(/^つや消し/, "フラット").replace(/^半光沢/, "セミグロス");
const byName = new Map();
// キャラクター色や原色セットなどのシリーズ色は、名前が同じでも別の色を狙っていることが多いので、各社の定番の番号だけを使う
const CORE = { mrcolor: /^C\d/, hobby: /^H\d/, tamiya: /./, gaia: /^\d/ };
for (const p of paints) {
	const k = nameKey(p.name);
	if (!BASIC.has(k) || !CORE[p.b].test(p.n) || p.status === "廃番") continue;
	const g = `${k}|${p.finish}`;
	byName.set(g, [...(byName.get(g) ?? []), p]);
}
for (const [, list] of byName)
	for (let i = 0; i < list.length; i++)
		for (let j = i + 1; j < list.length; j++)
			if (list[i].b !== list[j].b) link(key(list[i].b, list[i].n), key(list[j].b, list[j].n), "name", "名前とつやが同じ基本色");

// ---- 並べ替え・出力
const BRAND_ORDER = ["mrcolor", "hobby", "tamiya", "gaia"];
const LINE_ORDER = ["LP", "X", "XF", "TS", "AS"];
const numOf = (n) => Number((n.match(/\d+/) ?? ["0"])[0]);
paints.sort((a, b) =>
	BRAND_ORDER.indexOf(a.b) - BRAND_ORDER.indexOf(b.b) ||
	LINE_ORDER.indexOf(a.line ?? "") - LINE_ORDER.indexOf(b.line ?? "") ||
	a.n.replace(/\d+/, "").localeCompare(b.n.replace(/\d+/, "")) ||
	numOf(a.n) - numOf(b.n) || a.n.localeCompare(b.n));
for (const p of paints) {
	p.match?.sort((x, y) => rank(x.why) - rank(y.why) || BRAND_ORDER.indexOf(x.b) - BRAND_ORDER.indexOf(y.b) || numOf(x.n) - numOf(y.n));
	if (!p.std) delete p.std;
}

// 出典は {url, title} にそろえる(URLだけの出典には、わかる範囲で名前を付ける)
const SRC_TITLES = [
	[/mr-hobby\.com\/uploads\/catalogs/, "Mr.HOBBY 2026年版 カラーチャート(PDF)"],
	[/mr-hobby\.com\/ja\/dl\/catalog/, "Mr.HOBBY カタログ・カラーチャート"],
	[/mr-hobby\.com\/ja\/products\/detail\/1$/, "Mr.カラー 製品ページ"],
	[/mr-hobby\.com\/ja\/products\/detail\/35$/, "水性ホビーカラー 製品ページ"],
	[/mr-hobby\.com\/ja\/products\/detail\/2947$/, "Mr.カラーGX(GGX)18ml 製品ページ"],
];
function srcList(list = []) {
	const seen = new Set();
	return list
		.map((s) => (typeof s === "string" ? { url: s, title: SRC_TITLES.find(([re]) => re.test(s))?.[1] ?? new URL(s).hostname } : { url: s.url, title: s.title ?? new URL(s.url).hostname }))
		.filter((s) => /^https?:\/\//.test(s.url) && !seen.has(s.url) && seen.add(s.url));
}

const counts = Object.fromEntries(BRAND_ORDER.map((b) => [b, paints.filter((p) => p.b === b).length]));
const whyCount = { official: 0, standard: 0, name: 0 };
for (const p of paints) for (const m of p.match ?? []) whyCount[m.why]++;
const out = {
	updated: new Date().toISOString().slice(0, 10),
	counts,
	sources: {
		mrcolor: srcList(gsiC?.sources), hobby: srcList(gsiH?.sources), tamiya: srcList([...(tamiya?.sources ?? []), ...(tamiyaCompat?.source ? [tamiyaCompat.source] : [])]), gaia: srcList(gaia?.sources),
	},
	paints,
};
writeFileSync(new URL("../public/data/paints.json", import.meta.url), JSON.stringify(out));
console.log("counts", counts, "links(片方向)", whyCount);
if (missing.length) console.log(`公式の対応で相手が見つからない組 ${missing.length}件:`, missing.slice(0, 30).join(" / "));
const fams = {};
for (const p of paints) fams[p.fam] = (fams[p.fam] ?? 0) + 1;
console.log("系統", fams);
