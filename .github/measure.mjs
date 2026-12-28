// Runs once a day for free on GitHub. Reads the anonymous counters, adds one line to metrics/daily.csv,
// checks the stop rule, and tells search engines (IndexNow) when the page list has changed.
import fs from 'node:fs';
const BASE = process.env.COUNTER || 'https://abacus.jasoncameron.dev/get/eight34math/';
const SITE = 'https://imsameerkhan12.github.io/eight34/', KEY = 'bdf9b5d73378d238735253d5e5832d3f';
const names = ['visitors','check_started','check_done','day1_started','challenge_done','workbook_clicks','leads','pack_views','pack_clicks','shared','want_water','from_search','from_ai','from_social','from_official','from_other','from_direct','worry_math','worry_process','worry_equipment','worry_lab','worry_time'];
const day = new Date().toISOString().slice(0, 10), file = 'metrics/daily.csv';
fs.mkdirSync('metrics', { recursive: true });
const row = [];
for (const n of names) {
  let v = '';                                   // blank means "could not be read", never a guess
  try { const r = await fetch(BASE + n); if (r.status === 404) v = 0; else if (r.ok) v = (await r.json()).value ?? ''; } catch {}
  row.push(v);
}
const old = fs.existsSync(file) ? fs.readFileSync(file, 'utf8').trim().split('\n') : ['date,' + names.join(',')];
const kept = old.filter(l => !l.startsWith(day)); kept.push([day, ...row].join(',')); fs.writeFileSync(file, kept.join('\n') + '\n');
const started = kept.length > 1 ? kept[1].slice(0, 10) : day, age = Math.round((Date.parse(day) - Date.parse(started)) / 864e5);
const get = n => Number(row[names.indexOf(n)] || 0), v = get('visitors'), d = get('check_done'), out = [];
const read = row[names.indexOf('visitors')] !== '' && row[names.indexOf('check_done')] !== '';
if (!read) out.push('Counters could not be read today, so the stop rule was not checked.');
else if (age >= 60 && v < 300) out.push('STOP: under 300 visitors by day 60.');
else if (age >= 30 && v < 100) out.push('REWORK ONCE: under 100 visitors by day 30.');
if (read && v >= 300 && d < v * 0.2) out.push('REWORK THE CHECK ONCE: under 20% of visitors finish it.');
if (read && d >= 100) out.push('LOOK AT SALES: 100 finished checks reached. With no sale, stop the paid offer.');
fs.writeFileSync('metrics/status.txt', 'Day ' + age + ' (' + day + ')\n' + (out.join('\n') || 'No threshold reached.') + '\n');
const urls = [...fs.readFileSync('sitemap.xml', 'utf8').matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]), sent = 'metrics/indexed.txt';
if (!process.env.COUNTER && (!fs.existsSync(sent) || fs.readFileSync(sent, 'utf8').trim() !== urls.join('\n'))) {
  try { const r = await fetch('https://api.indexnow.org/indexnow', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ host: new URL(SITE).host, key: KEY, keyLocation: SITE + KEY + '.txt', urlList: urls }) }); if (r.status < 300) fs.writeFileSync(sent, urls.join('\n') + '\n'); console.log('IndexNow', r.status); } catch (e) { console.log('IndexNow failed', e.message); }
}
console.log(fs.readFileSync('metrics/status.txt', 'utf8'));
