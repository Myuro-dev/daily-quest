#!/usr/bin/env node
// Fetches live r/wallstreetbets ticker-mention stats (last 24h) from ApeWisdom's public API,
// saves a snapshot to data/wsb/YYYY-MM-DD.json and prints a summary for writing the daily WSB item.
// Usage: node scripts/wsb.js
const fs = require('fs');
const path = require('path');

const API = 'https://apewisdom.io/api/v1.0/filter/wallstreetbets/page/1';
const SOURCE_PAGE = 'https://apewisdom.io/subreddit/wallstreetbets/';
const decode = s => String(s).replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"');
const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };

(async () => {
  const r = await fetch(API, { headers: { 'User-Agent': 'daily-digest/1.0' } });
  if (!r.ok) { console.error(`ApeWisdom API failed: HTTP ${r.status}`); process.exit(1); }
  const rows = (await r.json()).results.map(x => ({
    rank: x.rank, ticker: x.ticker, name: decode(x.name), mentions: x.mentions, upvotes: x.upvotes,
    rank24hAgo: x.rank_24h_ago, mentions24hAgo: x.mentions_24h_ago,
  }));

  const date = today();
  const dir = path.join(__dirname, '..', 'data', 'wsb');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `${date}.json`), JSON.stringify({ date, fetched: new Date().toISOString(), source: SOURCE_PAGE, top: rows.slice(0, 25) }, null, 1) + '\n');

  const pct = (a, b) => b ? Math.round(100 * (a - b) / b) : null;
  const fmtChange = x => { const p = pct(x.mentions, x.mentions24hAgo); return p === null ? 'new' : (p > 0 ? '+' : '') + p + '%'; };
  console.log(`r/wallstreetbets mentions, last 24h (ApeWisdom, fetched ${new Date().toLocaleString()})`);
  console.log(`Source page for the item: ${SOURCE_PAGE}\n`);
  console.log('rank | ticker | name | mentions | vs 24h ago | rank 24h ago | upvotes');
  for (const x of rows.slice(0, 15))
    console.log(`${x.rank} | ${x.ticker} | ${x.name} | ${x.mentions} | ${fmtChange(x)} | ${x.rank24hAgo ?? '-'} | ${x.upvotes}`);

  // Movers: biggest rank jumps among the top 50 with real volume.
  const movers = rows.slice(0, 50).filter(x => x.mentions >= 20 && x.rank24hAgo && x.rank24hAgo - x.rank >= 5)
    .sort((a, b) => (b.rank24hAgo - b.rank) - (a.rank24hAgo - a.rank)).slice(0, 5);
  console.log('\nBiggest climbers (rank jump, >= 20 mentions):');
  console.log(movers.length ? movers.map(x => `${x.ticker} ${x.rank24hAgo} -> ${x.rank} (${x.mentions} mentions, ${fmtChange(x)})`).join('\n') : 'none');
  console.log(`\nSnapshot saved to data/wsb/${date}.json`);
})().catch(e => { console.error('WSB fetch failed:', e.message); process.exit(1); });
