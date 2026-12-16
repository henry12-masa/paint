// 法人向けの見本データ(CSV)を public/data/paints.json から作る。
// 使い方: node scripts/build-b2b-sample.mjs
// 出力: 営業/法人向け見本/塗料対応表_見本.csv
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const data = JSON.parse(fs.readFileSync(path.join(root, 'public/data/paints.json'), 'utf8'));
const outDir = path.join(root, '営業', '法人向け見本');
fs.mkdirSync(outDir, { recursive: true });

const BRAND = {
  mrcolor: 'GSIクレオス Mr.カラー',
  hobby: 'GSIクレオス 水性ホビーカラー',
  tamiya: 'タミヤカラー',
  gaia: 'ガイアカラー',
};
const WHY = { official: '公式', standard: '規格色', name: '名前' };
// 公式の対応の根拠になった資料
const BASIS = {
  mrcolor: 'https://www.mr-hobby.com/uploads/catalogs/01KSPS461YX0JD05FJ8HRWEPJD.pdf',
  hobby: 'https://www.mr-hobby.com/uploads/catalogs/01KSPS461YX0JD05FJ8HRWEPJD.pdf',
  tamiya: 'https://www.tamiya.com/japan/newstopics/2017/1116lacquer_paint/',
};

const byKey = new Map(data.paints.map((p) => [p.b + '/' + p.n, p]));
const pairs = [];
const seen = new Set();
for (const p of data.paints) {
  for (const m of p.match || []) {
    const t = byKey.get(m.b + '/' + m.n);
    if (!t) continue;
    if (m.note.includes('不確かさ')) continue; // 読み取りに自信のない行は見本に入れない
    const id = [p.b + '/' + p.n, t.b + '/' + t.n].sort().join('|');
    if (seen.has(id)) continue; // 往復の重複を1行にまとめる
    seen.add(id);
    pairs.push({ p, t, m });
  }
}

const pick = (why, test, limit) => pairs.filter((x) => x.m.why === why && test(x)).slice(0, limit);
const sample = [
  ...pick('official', (x) => x.p.b === 'mrcolor' || x.p.b === 'hobby', 20),
  ...pick('official', (x) => x.p.b === 'tamiya', 20),
  ...pick('standard', () => true, 99),
  ...pick('name', () => true, 12),
];

const head = [
  '元のメーカー', '元の番号', '元の色名', '元のつや', '元の種類', '元の販売状況',
  '対応先のメーカー', '対応先の番号', '対応先の色名', '対応先のつや', '対応先の種類', '対応先の販売状況',
  '根拠の区分', '根拠の説明', '根拠の資料URL', '元の出典URL', '対応先の出典URL', '確認日',
];
const rows = sample.map(({ p, t, m }) => [
  BRAND[p.b], p.n, p.name, p.finish, p.types.join('・'), p.status,
  BRAND[t.b], t.n, t.name, t.finish, t.types.join('・'), t.status,
  WHY[m.why], m.note, m.why === 'official' ? BASIS[p.b] || '' : '', p.src, t.src, data.updated,
]);
const esc = (v) => '"' + String(v ?? '').replace(/"/g, '""') + '"';
const csv = '﻿' + [head, ...rows].map((r) => r.map(esc).join(',')).join('\r\n') + '\r\n';
fs.writeFileSync(path.join(outDir, '塗料対応表_見本.csv'), csv);

const count = (why) => pairs.filter((x) => x.m.why === why).length;
console.log(JSON.stringify({
  見本の行数: rows.length,
  全体の対応数: { 公式: count('official'), 規格色: count('standard'), 名前: count('name') },
  収録色数: data.paints.length,
  確認日: data.updated,
}, null, 1));
