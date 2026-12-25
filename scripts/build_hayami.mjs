// 行き先ごとの早見表（往復の交通費・1泊の合計・1人）を運賃データから生成して index.html に書き込む
import fs from 'node:fs';
import { loadData, hayamiTable } from './extract_data.mjs';
const p = new URL('../index.html', import.meta.url);
const d = loadData(p);
const fmt = n => n.toLocaleString('ja-JP');
const body = hayamiTable(d).map(({ to, rows }, i) => {
  const name = d.AREAS[to].name;
  const tr = rows.map(r => `<tr><th scope="row"><a href="/?from=${r.from}&amp;to=c-${to}">${r.name}から${name}</a></th><td>${fmt(r.fare)}円${r.plane ? '<small>飛行機</small>' : ''}</td><td>${fmt(r.total)}円</td></tr>`).join('\n');
  return `<details class="hy" data-to="${to}"${i ? '' : ' open'}><summary>${name}へ<small>ホテル1泊 約${fmt(d.AREAS[to].hotel.biz)}円</small></summary><table>
<thead><tr><th scope="col">区間</th><th scope="col">往復の交通費</th><th scope="col">1泊の合計</th></tr></thead>
<tbody>
${tr}
</tbody></table></details>`;
}).join('\n');
const html = fs.readFileSync(p, 'utf8');
const re = /(<!-- hayami:start[^\n]*-->\n)[\s\S]*?(<!-- hayami:end -->)/;
if (!re.test(html)) throw new Error('hayami の置き場所が見つからない');
fs.writeFileSync(p, html.replace(re, (_, a, b) => a + body + '\n' + b));
console.log('hayami rebuilt:', (body.match(/<tbody>[\s\S]*?<\/tbody>/g) || []).length, '行き先', (body.match(/scope="row"/g) || []).length, '区間');
