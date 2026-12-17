# IT Daily - project guide

A personal daily digest with three tabs, each item tagged with a `section`:
- **IT & Security** (`"section": "it"`, the default): actively exploited vulnerabilities, important patches,
  breaches, and notable IT / AI / cloud industry news.
- **Markets** (`"section": "markets"`): the most important stock market news of the day.
- **Gaming** (`"section": "gaming"`): the most important video game industry news.
The user reads it in `index.html` and ticks items off as they look into them.

## Layout

- `data/days/YYYY-MM-DD.json` - one file per day. **Source of truth. Only edit these.**
- `data/history.md` - generated one-line-per-item list of everything ever covered. Read this for de-duplication.
- `data/digest.js` - generated, loaded by `index.html`. Never edit by hand.
- `scripts/build.js` - validates day files, rejects duplicates, regenerates the two files above.
- `index.html` - the checklist app. Read/flag state lives in the browser's localStorage (keyed by item `id`),
  so **never rename or reuse an existing item id**.

## Daily update procedure

1. Read `data/history.md` to know what's already been covered.
2. Research news from roughly the last 24-48 hours (since the newest day file). Prioritise, in order:
   - Actively exploited vulnerabilities / new CISA KEV entries / out-of-band patches
   - Critical vulns in widely used enterprise products (Microsoft, Cisco, Fortinet, Palo Alto, VMware, Citrix, Ivanti, Linux, browsers, popular dev tools/libraries)
   - Patch days (Microsoft Patch Tuesday = 2nd Tuesday, Oracle CPU, Chrome/Firefox/Apple security releases)
   - Major breaches/ransomware (confirmed > reported > leak-site claims), major cloud/SaaS outages
   - Significant industry, AI, cloud, regulation (EU/Finland/Nordics relevant: NIS2, EU AI Act, GDPR, Traficom/NCSC-FI alerts) news
   Good sources: CISA KEV, vendor advisories (MSRC, Cisco, Fortinet PSIRT), BleepingComputer, SecurityWeek,
   The Hacker News, The Register, Ars Technica, Techmeme, NCSC-FI (kyberturvallisuuskeskus.fi).
3. Skip anything already in `history.md`. If a story has **materially new** information (patch finally released,
   exploitation confirmed, breach confirmed by company), add a new item with `"followUpOf": "<earlier id>"`
   and say what changed in the title (e.g. "UPDATE: Exchange CVE-2026-145693 now patched").
4. Also research the other two tabs (see "Markets tab" and "Gaming tab" below).
   Write `data/days/<today>.json` with roughly 6-15 IT items, 3-6 markets items and 3-6 gaming items. Quality over quantity: skip filler, rumors, and stock-market fluff.
   If it was a quiet day, fewer items is fine.
5. Run `node scripts/build.js`. Fix any errors (they're usually duplicates) and re-run until it prints OK.
6. Publish: the site is GitHub Pages from `main` of https://github.com/Myuro-dev/daily-quest
   (live at https://myuro-dev.github.io/daily-quest/). Run `git pull --rebase`, then
   `git add data` and `git commit -m "Digest <today>"` and `git push`. Only commit files under `data/` in the daily run.
   If the push fails (e.g. expired GitHub login), keep the local commit and say so in the summary.

## Markets tab

- Cover: previous US session close (S&P 500, Nasdaq, Dow) and what drove it, big European/Nordic moves
  (incl. Nasdaq Helsinki when there is real news), central banks (Fed, ECB) and key macro data,
  big earnings especially tech, large M&A/IPOs, and anything big in crypto.
- Use only figures you found in sources; when sources disagree on a number, use the most consistently reported one.
- **News only: never write buy/sell/hold recommendations or price targets as advice.** Leave `action` empty.
- Severity = importance: high = market-moving (index swing over ~1%, central bank decision, mega-cap shock);
  medium = notable; info = good to know. Add `tickers` where relevant.
- **r/wallstreetbets (WSB)**: Reddit blocks AI access, so never try to reach reddit.com. Instead, every day run
  `node scripts/wsb.js`. It pulls live r/wallstreetbets ticker-mention stats for the last 24h from ApeWisdom,
  saves a snapshot to `data/wsb/<today>.json` (commit it with the rest of `data/`) and prints the top tickers and biggest climbers.
  - Write 1 WSB item per day from that output (2 only if something wild is going on, like a squeeze or a ticker going from
    nowhere to top 3). Say what the sub is hyped about: top names, big jumps or drops in mentions vs 24h ago, and how it ties to
    the day's real market moves. Neutral, slightly fun tone. Use only the script's numbers.
  - Every WSB item: `"section": "markets"`, `"severity": "meme"` (shown last, with a WSB badge), `"tags"` includes `"wsb"`,
    `"confidence": "reported"`, source = the ApeWisdom page the script prints. The build script enforces this.
  - It's crowd sentiment, not fact: never use it as a fact in normal items and never frame it as advice.
  - If the script fails, skip the WSB item that day and mention it in the summary. Don't fall back to news articles about WSB.

## Gaming tab

- Cover: big announcements and releases, platform news (PlayStation, Xbox, Nintendo, Steam/Valve, PC hardware/GPUs),
  industry business (layoffs, acquisitions, studio closures, sales milestones), security incidents at game companies,
  and major sales/events. Bundle smaller items into one weekly-style roundup item instead of many tiny ones.
- `action` is usually empty, except for security incidents (e.g. "turn on 2FA").

## Item schema

```json
{
  "id": "kebab-case-unique-forever",
  "section": "it | markets | gaming   (omit = it)",
  "category": "it: vulnerability | patch | breach | ai | cloud | industry | regulation | tool
               markets: markets | macro | earnings | deals | tech-stocks | crypto
               gaming: release | industry | hardware | platform | deals | security",
  "severity": "critical | high | medium | low | info",
  "confidence": "confirmed | reported | claim",
  "title": "Short, specific headline (include CVE when there is one)",
  "summary": "2-4 sentences: what happened and why it matters.",
  "action": "Concrete thing an IT person should do, or empty string",
  "cves": ["CVE-YYYY-NNNNN"],
  "tickers": ["MSFT"]   (optional, mainly markets),
  "tags": ["vendor", "product"],
  "sources": [{ "title": "Outlet: headline", "url": "https://..." }],
  "followUpOf": "optional earlier item id"
}
```

Day file: `{ "date": "YYYY-MM-DD", "headline": "IT one-liner", "headlines": { "markets": "...", "gaming": "..." }, "items": [...] }`

Severity guide: critical = exploited or CVSS 9+ in widely deployed product; high = exploited niche product or
important patch; medium = notable patch/news worth knowing; low/info = general awareness.
Only cite URLs you actually found; never invent CVE numbers or sources. Mark leak-site claims as `"claim"`.

## User preferences

- Language: English.
- Main focus: **Security** (exploited vulns, KEV, zero-days, breaches, ransomware, threat-actor campaigns, phishing trends),
  **Microsoft / Azure / M365** (Windows, Windows Server, Exchange, Entra ID, Intune, Defender, Azure services)
  and **Finland / EU** (NCSC-FI / Kyberturvallisuuskeskus alerts, Traficom, NIS2, EU AI Act, GDPR, Nordic incidents).
  Search these specifically every day and give them the most depth. Still include any critical, widely
  exploited vulnerability in other products, plus the big general IT/AI news, but keep that to a lighter touch.
- **Regional weighting (all three tabs): give Finnish and European news extra weight over global news.**
  Global news is still needed, and truly big global stories always get in, but when choosing between items of
  similar importance prefer the Finnish/EU one, rate it one notch higher in severity if it's borderline, and
  search Finnish/EU sources every day:
  - IT & Security: Kyberturvallisuuskeskus / NCSC-FI (alerts and weekly reviews), Traficom, ENISA, CERT-EU,
    Yle, Helsingin Sanomat, Tivi, Kauppalehti, Talouselämä; incidents at Finnish/Nordic companies and public sector;
    EU regulation (NIS2, Cyber Resilience Act, AI Act, DORA, GDPR fines, DMA/DSA).
  - Markets: Nasdaq Helsinki (OMXH25, big Finnish companies like Nokia, Nordea, Kone, Neste, UPM, Sampo, Wärtsilä),
    STOXX 600 / DAX and other European exchanges, ECB and Bank of Finland, eurozone macro data;
    sources like Kauppalehti, Yle, Inderes, Reuters Europe. Still cover the US close and the Fed.
  - Gaming: Finnish studios (Supercell, Remedy, Rovio, Housemarque, Frozenbyte, Metacore etc.) and European ones
    (CD Projekt, Ubisoft, Paradox, Embracer), EU rules affecting games (consumer protection, loot boxes, DMA app stores).
- Add new preferences here as the user gives feedback.
