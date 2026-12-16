import { env } from "cloudflare:workers";

export interface Report {
	id: number;
	thread: string;
	body: string;
	created_at: string;
}

const db = () => (env as unknown as { DB: D1Database }).DB;

/** EmDashの管理外の表なので、使うときに作る */
async function ready() {
	await db()
		.prepare("CREATE TABLE IF NOT EXISTS paint_reports (id INTEGER PRIMARY KEY AUTOINCREMENT, thread TEXT NOT NULL, body TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now')))")
		.run();
}

export async function addReport(thread: string, body: string) {
	await ready();
	// いたずらで表が膨らまないよう、1時間あたりの受付数に上限を設ける
	const recent = await db().prepare("SELECT COUNT(*) AS n FROM paint_reports WHERE created_at > datetime('now', '-1 hour')").first<{ n: number }>();
	if ((recent?.n ?? 0) >= 20) return false;
	await db().prepare("INSERT INTO paint_reports (thread, body) VALUES (?, ?)").bind(thread, body).run();
	return true;
}

export async function listReports() {
	await ready();
	const { results } = await db().prepare("SELECT id, thread, body, created_at FROM paint_reports ORDER BY id DESC LIMIT 200").all<Report>();
	return results;
}

export async function deleteReport(id: number) {
	await ready();
	await db().prepare("DELETE FROM paint_reports WHERE id = ?").bind(id).run();
}
