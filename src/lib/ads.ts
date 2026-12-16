// AdSense の広告ユニット(サイトごとに AdSense 管理画面で作成)
export const AD_CLIENT = "ca-pub-8398161859137802";
// サイト専用のユニットをAdSenseで作ったら入れる。空にすると広告枠を出さない
export const AD_SLOTS: Record<"side" | "article", string> = {
	/** ディスプレイ・縦長レスポンシブ:記事のサイドバー */
	side: "1961500574", // 塗り継ぐ サイド縦長
	/** 記事内広告:本文の途中、対応表の上、色ごとのページの説明の下 */
	article: "5980636633", // 塗り継ぐ 記事内
};

type Block = { _type?: string; style?: string };

/**
 * 本文(Portable Text)を n 個目の見出しの直前で2つに分ける。
 * 見出しは h2 があれば h2、なければ h3 を数える。足りなければ後半は空。
 */
export function splitAtHeading<T extends Block>(blocks: T[], n = 2): [T[], T[]] {
	const level = blocks.some((b) => b.style === "h2") ? "h2" : "h3";
	let seen = 0;
	const at = blocks.findIndex((b) => b._type === "block" && b.style === level && ++seen === n);
	return at > 0 ? [blocks.slice(0, at), blocks.slice(at)] : [blocks, []];
}
