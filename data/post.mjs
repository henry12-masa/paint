import { doc } from "./doc.mjs";

/**
 * 記事1本。
 * date: 公開日(YYYY-MM-DD)
 */
export const post = ({ slug, date, title, excerpt, category, tags = [], body }) => ({
	slug, date, title, excerpt, category, tags, ...doc(body),
});
