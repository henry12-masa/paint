// カテゴリとタグ
export const CATEGORIES = [
	{ slug: "convert", label: "塗料の置き換え", lead: "説明書の指定色を手持ちの塗料に置き換えるときの手順と注意点。" },
	{ slug: "color", label: "色とつや", lead: "つやの違い、規格色の読み方など、色を選ぶときに知っておきたいこと。" },
	{ slug: "basics", label: "塗料の基礎", lead: "ラッカー・水性・アクリル・エナメルの違いと、重ね塗りの順番。" },
	{ slug: "use", label: "目的別ガイド", lead: "フィギュア、3Dプリント、ジオラマ、工作、仕事の色見本など、塗りたいものから必要な塗料と道具を探す。" },
];

export const TAGS = {
	beginner: "はじめての人へ",
	howto: "手順",
};

export const categoryBySlug = Object.fromEntries(CATEGORIES.map((c) => [c.slug, c]));
