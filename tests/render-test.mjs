// The screens' HTML for the cases the plant asked about: operators entered with a decimal,
// empty comments, the "Lowest" line and the big cards' last shifts.
// Run: node tests/render-test.mjs
import assert from "node:assert/strict";
import { loadScripts } from "./load.mjs";

const G = loadScripts(["js/config.js", "js/reader.js", "js/metrics.js", "js/render.js", "js/sample.js"]);
const now = new Date("2026-12-02T17:00:00Z"); // Wed 12/2, 12:00 PM plant time, 1st shift
const text = (html) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const card = (html, name) => {
  const i = html.indexOf(`<div class="c-name">${name}</div>`);
  assert.ok(i > 0, name + " card on screen");
  return html.slice(html.lastIndexOf('<div class="card', i), html.indexOf('<div class="card', i + 1) > 0 ? html.indexOf('<div class="card', i + 1) : undefined);
};

/** Sample data with only `show` on the TV, `ops` operators in each and `expected` per cell. */
function data(show, ops, expected) {
  const d = G.sampleData(now);
  const sh = G.currentShift(G.plantClock(now));
  for (const n of show) {
    const b = d.cells[n].weeks[G.mondayOf(sh.dayISO)][sh.key];
    if (ops !== undefined) b.ops = ops;
    b.parts = b.parts.map((p) => Object.assign({}, p, { comment: undefined }));
  }
  d.showCells = show;
  d.expected = expected;
  return d;
}

// --- 1. Operators with a decimal (1.5 per AWL): shown as 1.5, not rounded to 2
{
  const html = G.renderPlant(G.buildView(data(["AWL1", "AWL2"], 1.5, { AWL1: 2, AWL2: 2 }), now), now);
  const awl1 = text(card(html, "AWL1"));
  assert.match(awl1, / 1\.5 \/2 /, "the card shows 1.5 / 2");
  assert.match(card(html, "AWL1"), /pill pill-short/, "still short of the 2 expected");
  const kpis = text(html.slice(html.indexOf('<div class="kpis'), html.indexOf("<section")));
  assert.match(kpis, / 3 \/4 PERSONNEL /);
  assert.match(kpis, /1 missing · AWL1, AWL2/, "two cells short: the total and who");
  const one = G.renderPlant(G.buildView(data(["AWL1", "AWL2"], 1.5, { AWL1: 1.5, AWL2: 2 }), now), now);
  assert.match(text(one), /AWL2: 0\.5 missing/, "one cell short: its name and how many");
  assert.doesNotMatch(card(one, "AWL1"), /pill-short/, "1.5 of 1.5 expected is staffed");
  const cellHtml = text(G.renderCell(G.buildView(data(["AWL1"], 1.5, {}), now), "AWL1", now));
  assert.match(cellHtml, /OPERATORS 1\.5 /);
  assert.match(cellHtml, /\(1\.5 operators\)/);
}

// --- 2. No comments this shift: no COMMENTS box (no how-to line on the TV); with one, the box
{
  const d = data(["AWL1", "AWL2"], 2, {});
  let html = G.renderPlant(G.buildView(d, now), now);
  assert.doesNotMatch(html, /COMMENTS|Type text in ACTUAL/, "empty comments box hidden");
  const sh = G.currentShift(G.plantClock(now));
  const b = d.cells.AWL2.weeks[G.mondayOf(sh.dayISO)][sh.key];
  b.parts[1] = Object.assign({}, b.parts[1], { actual: null, comment: "Waiting on material" });
  html = G.renderPlant(G.buildView(d, now), now);
  assert.doesNotMatch(card(html, "AWL1"), /COMMENTS/);
  assert.match(text(card(html, "AWL2")), /COMMENTS · 1ST SHIFT .*Waiting on material/);
}

// --- 3. "Lowest" under PLANT TO GOAL only with 3 cells or more reporting (with 2 it repeats the cards)
{
  const plantKpi = (show) => text(G.renderPlant(G.buildView(data(show, 2, {}), now), now).match(/<div class="kpi ">.*?PLANT TO GOAL.*?<\/div><\/div><\/div>/s)[0]);
  assert.doesNotMatch(plantKpi(["AWL1", "AWL2"]), /Lowest/, "2 cells: no Lowest");
  assert.match(plantKpi(["TK1", "AWL1", "AWL2"]), /Lowest: \S+ \d+%/, "3 cells: the lowest is named");
}

// --- 4. Big cards: the last shifts' % to goal under the parts (8 with 2 cards, 6 with 3, 4 with 4)
{
  const chips = (show, name) => (card(G.renderPlant(G.buildView(data(show, 2, {}), now), now), name).match(/class="hc[ "]/g) || []).length;
  assert.equal(chips(["AWL1", "AWL2"], "AWL1"), 8);
  assert.match(text(card(G.renderPlant(G.buildView(data(["AWL1", "AWL2"], 2, {}), now), now), "AWL2")), /LAST SHIFTS · TO GOAL .* NOW \d+%/);
  assert.equal(chips(["TK1", "AWL1", "AWL2"], "TK1"), 6);
  assert.equal(chips(["TK1", "TK2", "AWL1", "AWL2"], "AWL2"), 4);
}

console.log("render-test: ok");
