import assert from 'node:assert/strict';
import { loadData, fareBetween, hayamiCell, hayamiTable } from '../scripts/extract_data.mjs';
const d = loadData();
// 出典: スマートEX発売額（のぞみ・通常期・指定席・2025-04-01時点）
assert.equal(d.FARE['tokyo-osaka'].s[0], 14520);
assert.equal(d.FARE['tokyo-nagoya'].s[0], 11100);
assert.equal(d.FARE['hiroshima-fukuoka'].s[0], 9430);
// 東京→大阪 新幹線 片道
assert.equal(fareBetween(d,'tokyo','osaka').shinkansen.price, 14520);
// 早見表: 東京発→大阪へ 1泊 = 14,520×2 + ビジホ12,000 = 41,040
assert.equal(hayamiCell(d,'tokyo','osaka').total, 41040);
// 東京→札幌は新幹線なし→飛行機中間値 (8000+22000)/2=15,000 → 30,000+9,500=39,500 ✈
assert.deepEqual(hayamiCell(d,'tokyo','sapporo'), { total: 39500, plane: true });
// 関東内は同一エリア扱い（在来線 800）
assert.deepEqual(fareBetween(d,'tokyo','saitama'), { same: true, local: 800 });
// 全FAREの手段が最低1つある・分の値がある
for (const [k,v] of Object.entries(d.FARE)) { assert.ok(v.s||v.p||v.b, k); for (const m of ['s','p','b']) if (v[m]) assert.ok(v[m].every(n=>Number.isInteger(n)&&n>0), k+m); }
// 全会場のエリアが存在する
for (const st of d.STADIUMS) assert.ok(d.AREAS[st.area], st.name);
// 早見表の静的HTMLがデータと一致する
import fs from 'node:fs';
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const seen = [...html.matchAll(/<details class="hy" data-to="(\w+)"[\s\S]*?<\/details>/g)].flatMap(m =>
  [...m[0].matchAll(/from=(\w+)&amp;to=c-(\w+)">[^<]+<\/a><\/th><td>([\d,]+)円(<small>飛行機<\/small>)?<\/td><td>([\d,]+)円/g)].map(x => { assert.equal(x[2], m[1]); return [x[1], x[2], +x[3].replace(/,/g,''), !!x[4], +x[5].replace(/,/g,'')]; }));
const expect = hayamiTable(d).flatMap(t => t.rows.map(r => [r.from, t.to, r.fare, r.plane, r.total]));
assert.ok(expect.length > 60);
assert.deepEqual(seen, expect, '早見表がデータと一致しない: scripts/build_hayami.mjs を実行する');
// 2026-12-25 に足した8つの出発地: 公式の料金表（_sources/smartex_reserved.txt）の数字と一致する
const src = fs.readFileSync(new URL('../_sources/smartex_reserved.txt', import.meta.url), 'utf8');
const nums = t => (t.match(/\d{1,2},\d{3}/g) || []).map(x => +x.replace(',', ''));
const page = n => src.split('=== page ' + n)[1].split('=== page')[0];
const line = (n, st) => nums(page(n).split('\n').find(l => l.startsWith(st + ' ') && l.endsWith(' ' + st) && /\d,\d{3}/.test(l)));
const S = k => d.FARE[k].s[0];
const kyoto = line(1,'京都'), kobe = line(1,'新神戸'), okayama = line(1,'岡山'), kokura = line(1,'小倉'), hakata = line(1,'博多'), hiro = line(1,'広島'), kuma = line(1,'熊本'), kago = line(1,'鹿児島中央'), osaka = line(1,'新大阪');
// 1ページ目の並び: 東京 品川 新横浜 名古屋 京都 新大阪 新神戸 （西明石は岡山より先の行に無い） 姫路 岡山 福山 広島 徳山 新山口 小倉 博多
assert.deepEqual([S('kyoto-tokyo'),S('kyoto-nagoya'),S('kyoto-osaka'),S('kyoto-hiroshima'),S('kyoto-fukuoka')], [kyoto[0],kyoto[3],osaka[4],hiro[4],hakata[4]]);
assert.deepEqual([S('kobe-tokyo'),S('kobe-nagoya'),S('kobe-osaka'),S('kobe-hiroshima'),S('kobe-fukuoka')], [kobe[0],kobe[3],kobe[5],hiro[6],hakata[6]]);
assert.deepEqual([S('okayama-tokyo'),S('okayama-nagoya'),S('okayama-osaka'),S('okayama-hiroshima'),S('okayama-fukuoka')], [okayama[0],okayama[3],okayama[5],hiro[8],hakata[8]]);
assert.deepEqual([S('kitakyushu-tokyo'),S('kitakyushu-nagoya'),S('kitakyushu-osaka'),S('kitakyushu-hiroshima'),S('kitakyushu-fukuoka')], [kokura[0],kokura[3],kokura[5],kokura[10],hakata[13]]);
for (const [k, v] of [['kumamoto', kuma], ['kagoshima', kago]]) assert.deepEqual([S(k+'-tokyo'),S(k+'-nagoya'),S(k+'-osaka'),S(k+'-hiroshima'),S(k+'-fukuoka')], [v[0],v[3],v[5],v[10],v[14]]);
// 静岡・浜松は2ページ目（ひかり・こだま）。のぞみに乗り継ぐ広島・博多は、名古屋からの加算額（1ページ目と2ページ目の差）を足す
const h = st => line(2, st), cols = page(2).split('\n').filter(l => /^(\S+) .*\d,\d{3}.* \1$/.test(l)).map(l => l.split(' ')[0]); cols.unshift('東京');
const H = (a, b) => h(b)[cols.indexOf(a)];
const add = b => line(1, b)[3] - H('名古屋', b);
for (const [k, st] of [['shizuoka','静岡'],['hamamatsu','浜松']]) assert.deepEqual([S(k+'-tokyo'),S(k+'-nagoya'),S(k+'-osaka'),S(k+'-hiroshima'),S(k+'-fukuoka')], [H('東京',st),H(st,'名古屋'),H(st,'新大阪'),H(st,'広島')+add('広島'),H(st,'博多')+add('博多')]);
console.log('calc.test ok');
