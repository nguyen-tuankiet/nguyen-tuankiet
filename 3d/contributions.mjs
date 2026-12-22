// Saves the public GitHub contribution calendar to contributions.json. Usage: node contributions.mjs
import { writeFileSync } from "node:fs";
const USER = "nguyen-tuankiet";
const r = await fetch(`https://github.com/users/${USER}/contributions`); if (!r.ok) throw new Error(`GitHub answered ${r.status}`);
const html = await r.text(), counts = {};
for (const [, id, text] of html.matchAll(/<tool-tip[^>]*for="([^"]+)"[^>]*>([^<]*)/g)) counts[id] = parseInt(text.replace(/,/g, "")) || 0;
const days = [...html.matchAll(/<td[^>]*data-date="([^"]+)"[^>]*id="([^"]+)"/g)].map(([, date, id]) => [date, counts[id] ?? 0]).sort((a, b) => (a[0] < b[0] ? -1 : 1));
if (days.length < 300) throw new Error("Could not read the calendar; GitHub may have changed its page");
writeFileSync(new URL("./contributions.json", import.meta.url), JSON.stringify({ total: days.reduce((s, d) => s + d[1], 0), days }));
console.log(`${days.length} days, ${days.reduce((s, d) => s + d[1], 0)} contributions, ${days[0][0]} to ${days.at(-1)[0]}`);
