#!/usr/bin/env node
// Validates every data/days/*.json, checks for duplicates across days,
// and writes data/digest.js (loaded by index.html) + data/history.md (compact memory index).
// Usage: node scripts/build.js
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const daysDir = path.join(root, 'data', 'days');
// Each tab ("section") has its own categories. Items without a section default to "it".
const SECTIONS = {
  it: ['vulnerability', 'patch', 'breach', 'ai', 'cloud', 'industry', 'regulation', 'tool'],
  markets: ['markets', 'macro', 'earnings', 'deals', 'tech-stocks', 'crypto'],
  gaming: ['release', 'industry', 'hardware', 'platform', 'deals', 'security'],
};
const SEVERITIES = ['critical', 'high', 'medium', 'low', 'info', 'meme'];
const isWsbUrl = u => /reddit\.com\/r\/wallstreetbets/i.test(u || '');
const CONFIDENCE = ['confirmed', 'reported', 'claim'];

const errors = [];
const warnings = [];
const days = [];
const seenIds = new Map();   // id -> date
const seenCves = new Map();  // cve -> {date,id}
const seenUrls = new Map();  // url -> {date,id}

const norm = s => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const seenTitles = new Map();

const files = fs.readdirSync(daysDir).filter(f => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort();
for (const file of files) {
  let day;
  try { day = JSON.parse(fs.readFileSync(path.join(daysDir, file), 'utf8')); }
  catch (e) { errors.push(`${file}: invalid JSON - ${e.message}`); continue; }
  const date = file.slice(0, 10);
  if (day.date !== date) errors.push(`${file}: "date" must be ${date}`);
  if (!Array.isArray(day.items)) { errors.push(`${file}: "items" must be an array`); continue; }

  for (const it of day.items) {
    const where = `${file} [${it.id || '?'}]`;
    if (!it.id || !/^[a-z0-9-]+$/.test(it.id)) errors.push(`${where}: id must be kebab-case`);
    if (!it.title) errors.push(`${where}: missing title`);
    it.section = it.section || 'it';
    const cats = SECTIONS[it.section];
    if (!cats) errors.push(`${where}: section must be one of ${Object.keys(SECTIONS).join(', ')}`);
    else if (!cats.includes(it.category)) errors.push(`${where}: category for section "${it.section}" must be one of ${cats.join(', ')}`);
    if (!SEVERITIES.includes(it.severity)) errors.push(`${where}: severity must be one of ${SEVERITIES.join(', ')}`);
    if (it.confidence && !CONFIDENCE.includes(it.confidence)) errors.push(`${where}: confidence must be one of ${CONFIDENCE.join(', ')}`);
    if (!Array.isArray(it.sources) || !it.sources.length) errors.push(`${where}: needs at least one source`);
    it.cves = it.cves || []; it.tags = it.tags || [];
    // r/wallstreetbets: markets only, always tagged "wsb" with "meme" priority, never presented as confirmed.
    const wsb = it.tags.includes('wsb') || it.severity === 'meme' || (it.sources || []).some(s => isWsbUrl(s.url));
    if (wsb) {
      if (it.section !== 'markets') errors.push(`${where}: WSB/meme items belong in the markets section`);
      if (it.severity !== 'meme') errors.push(`${where}: WSB items must have severity "meme"`);
      if (!it.tags.includes('wsb')) errors.push(`${where}: WSB items must include the "wsb" tag`);
      if (it.confidence === 'confirmed') errors.push(`${where}: WSB items can't be "confirmed" (use "claim" or "reported")`);
    }

    if (seenIds.has(it.id)) errors.push(`${where}: duplicate id (already used on ${seenIds.get(it.id)})`);
    seenIds.set(it.id, date);

    // Follow-ups are allowed to repeat CVEs/URLs of the item they update.
    const follow = it.followUpOf;
    if (follow && !seenIds.has(follow)) errors.push(`${where}: followUpOf "${follow}" not found in earlier days`);

    for (const cve of it.cves) {
      const prev = seenCves.get(cve);
      if (prev && prev.id !== follow && prev.date !== date) errors.push(`${where}: ${cve} already covered by ${prev.id} (${prev.date}). Set "followUpOf": "${prev.id}" if this is genuinely new info.`);
      if (!prev) seenCves.set(cve, { date, id: it.id });
    }
    // WSB items cite the same live tracker page every day, so skip the repeated-URL warning for them.
    if (!it.tags.includes('wsb')) for (const s of it.sources || []) {
      const prev = seenUrls.get(s.url);
      if (prev && prev.date !== date && prev.id !== follow) warnings.push(`${where}: source URL already used by ${prev.id} (${prev.date})`);
      if (!prev) seenUrls.set(s.url, { date, id: it.id });
    }
    const t = norm(it.title);
    if (seenTitles.has(t) && seenTitles.get(t) !== date) errors.push(`${where}: same title as an item on ${seenTitles.get(t)}`);
    seenTitles.set(t, date);
  }
  days.push(day);
}

warnings.forEach(w => console.warn('WARN  ' + w));
if (errors.length) {
  errors.forEach(e => console.error('ERROR ' + e));
  console.error(`\n${errors.length} error(s). digest.js NOT updated.`);
  process.exit(1);
}

days.sort((a, b) => b.date.localeCompare(a.date));
const out = `// GENERATED by scripts/build.js - do not edit. Edit data/days/*.json instead.\nwindow.DIGEST = ${JSON.stringify({ generated: new Date().toISOString(), days }, null, 1)};\n`;
fs.writeFileSync(path.join(root, 'data', 'digest.js'), out);

// Compact history for de-duplication by the daily job (one line per item).
const lines = ['# Covered items (generated - newest first)', '', 'date | section | id | category | CVEs | title', '---|---|---|---|---|---'];
for (const d of days) for (const it of d.items)
  lines.push(`${d.date} | ${it.section} | ${it.id} | ${it.category} | ${it.cves.join(' ') || '-'} | ${it.title.replace(/\|/g, '/')}`);
fs.writeFileSync(path.join(root, 'data', 'history.md'), lines.join('\n') + '\n');

const total = days.reduce((n, d) => n + d.items.length, 0);
console.log(`OK  ${days.length} day(s), ${total} item(s). Wrote data/digest.js and data/history.md`);
