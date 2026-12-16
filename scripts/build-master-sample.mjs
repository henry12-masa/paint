// 法人向けの「商品マスタ」の見本(CSV)を、姉妹サイトの名簿から作る。
// 使い方: node scripts/build-master-sample.mjs
// 出力: 営業/法人向け見本/商品マスタ_見本.csv
// 読むだけで、姉妹サイトのファイルは書き換えない。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const desktop = path.resolve(root, '..');
const load = (rel) => import(pathToFileURL(path.join(desktop, rel)).href);
const outDir = path.join(root, '営業', '法人向け見本');
fs.mkdirSync(outDir, { recursive: true });

const scale = (await load('scale-curation/data/catalog/roster.mjs')).loadRoster();
const ngauge = (await load('ngauge-curation/data/catalog/roster.mjs')).loadRoster();
const gunpla = (await load('gunpla-curation/data/catalog/load.mjs')).loadCatalog();

// 名簿全体から等間隔に n 件とる(かたよらないように)
const spread = (list, n) => Array.from({ length: Math.min(n, list.length) }, (_, i) => list[Math.floor((i * list.length) / n)]);

const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const NG_CAT = { shinkansen: '新幹線', limited: '特急形電車', emu: '電車', dmu: '気動車', sloc: '蒸気機関車', eloc: '電気機関車', dloc: 'ディーゼル機関車', coach: '客車', freight: '貨車', private: '私鉄', overseas: '海外', other: 'そのほか' };

const rows = [];
// タミヤ スケールモデル:品番・価格・発売日・公式の状態がそろう
const sc = scale.filter((k) => k.ym && k.status);
for (const k of [
  ...spread(sc.filter((k) => k.status === '定番製品'), 16),
  ...spread(sc.filter((k) => k.status === '生産休止製品'), 10),
  ...spread(sc.filter((k) => k.status === '特別販売製品'), 4),
]) {
  rows.push(['スケールモデル', 'タミヤ', k.it, k.n, k.cat, k.scale, k.day || k.ym, k.price ?? '', k.status, '', '',
    'メーカー公式の製品ページ', `https://www.tamiya.com/japan/products/${k.it}/index.html`]);
}
// Nゲージ:品番と発売月(価格はなし)
const tomix = ngauge.filter((k) => k.c === 'tomix' && k.d);
for (const k of [...spread(tomix.filter((k) => k.re), 5), ...spread(tomix.filter((k) => !k.re), 10)]) {
  rows.push(['Nゲージ', 'TOMIX', k.item, k.n, NG_CAT[k.s] ?? k.s, '1/150', k.d, '', '', k.l ? '限定' : '', k.re ? `再生産 ${k.re}` : '',
    'メーカー公式の全製品一覧(CSV)', 'https://www.tomytec.co.jp/tomix/common/csv/products_list.csv']);
}
for (const k of spread(ngauge.filter((k) => k.c === 'kato' && k.d), 15)) {
  rows.push(['Nゲージ', 'KATO', k.item, k.n, NG_CAT[k.s] ?? k.s, '1/150', k.d, '', '', k.l ? '限定' : '', k.ship ? '年月はいちばん新しい出荷日(初回の発売月ではない)' : '',
    'メーカー公式の製品情報', 'https://www.katomodels.com' + String(k.src).replace(/^kato:/, '')]);
}
// ガンプラ:品番・価格なし。official / url のある行は、公式の商品一覧をもとに直した・足した行
const gp = gunpla.filter((k) => k.d);
for (const k of [...spread(gp.filter((k) => k.official || k.url), 10), ...spread(gp.filter((k) => !k.official && !k.url), 10)]) {
  const official = Boolean(k.official || k.url);
  rows.push(['ガンプラ', 'BANDAI SPIRITS', '', k.n, k.g, k.s || '', k.d, '', '', k.l ? '限定' : '', k.w || '',
    official ? 'メーカー公式の商品一覧をもとに訂正・追加した行' : '公式以外の一覧が出典(2026-10-31に公式の商品一覧と突き合わせたが、行ごとの記録はない)', k.url || '']);
}

const head = ['分野', 'メーカー', '品番', '製品名', 'シリーズ・分類', 'スケール', '発売年月(日)', '定価(税込・円)', 'メーカーの販売状況', '限定', '補足', '出典の種類', '出典URL', '見本の作成日'];
const esc = (v) => '"' + String(v ?? '').replace(/"/g, '""') + '"';
const csv = '﻿' + [head, ...rows.map((r) => [...r, today])].map((r) => r.map(esc).join(',')).join('\r\n') + '\r\n';
fs.writeFileSync(path.join(outDir, '商品マスタ_見本.csv'), csv);

const rate = (list, f) => Math.round((list.filter(f).length / list.length) * 100) + '%';
console.log(JSON.stringify({
  見本の行数: rows.length,
  名簿の件数: { スケールモデル: scale.length, Nゲージ: ngauge.length, ガンプラ: gunpla.length },
  埋まり具合: {
    スケールモデル: { 品番: rate(scale, (k) => k.it), 定価: rate(scale, (k) => k.price != null), 発売年月: rate(scale, (k) => k.ym), 発売日まで: rate(scale, (k) => k.day), 販売状況: rate(scale, (k) => k.status) },
    Nゲージ: { 品番: rate(ngauge, (k) => k.item), 年月: rate(ngauge, (k) => k.d), 定価: '0%' },
    ガンプラ: { 品番: '0%', 定価: '0%', 発売年月: rate(gunpla, (k) => k.d), 公式をもとに訂正・追加した行: rate(gunpla, (k) => k.official || k.url) },
  },
}, null, 1));
