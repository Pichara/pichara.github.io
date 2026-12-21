import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import {
  HISTORY_EVENTS,
  LANES,
  buildHistoryRows,
  laneIndex
} from "../src/components/historyTree.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dataTs = readFileSync(join(root, "src", "data.ts"), "utf8");
const experienceTsx = readFileSync(
  join(root, "src", "components", "Experience.tsx"),
  "utf8"
);

const rows = buildHistoryRows(HISTORY_EVENTS);
const byId = new Map(rows.map((row) => [row.event.id, row]));

test("history runs chronologically from 2018 to 2026, gap right after the start", () => {
  const years = HISTORY_EVENTS.map((event) => event.year).filter(Boolean);
  assert.equal(years[0], "2018");
  assert.equal(years[years.length - 1], "2026");
  assert.deepEqual(years, [...years].sort());
  assert.equal(HISTORY_EVENTS[0].lane, "main");
  assert.equal(HISTORY_EVENTS[1].kind, "gap");
  assert.deepEqual(byId.get("gap-2019-2021").activeLanes, ["main"]);
});

test("vida-viva forks the work lane in 2022 and merges back in Jun 2023", () => {
  const fork = byId.get("vida-viva");
  assert.equal(fork.event.kind, "fork");
  assert.equal(fork.event.branch, "work/vida-viva");
  assert.equal(fork.curveFrom, "main");
  assert.ok(fork.activeLanes.includes("work"));

  const merge = byId.get("vida-viva-merge");
  assert.equal(merge.event.kind, "merge");
  assert.equal(merge.event.lane, "main");
  assert.equal(merge.curveFrom, "work");
  assert.ok(merge.activeLanes.includes("work"), "work line ends at the merge dot");

  const after = byId.get("github-projects");
  assert.ok(!after.activeLanes.includes("work"), "work lane is closed after the merge");
});

test("preparing the move to Canada is a point on main, not its own branch", () => {
  const move = byId.get("move-to-canada");
  assert.equal(move.event.lane, "main");
  assert.equal(move.event.kind, "commit");
  assert.equal(move.curveFrom, null);
});

test("college opens Sep 2024 and stays open in parallel through HEAD", () => {
  const college = byId.get("conestoga");
  assert.equal(college.event.kind, "fork");
  assert.equal(college.event.branch, "college/conestoga");
  for (const id of ["conhacks", "gdg", "delta", "head"]) {
    assert.ok(byId.get(id).activeLanes.includes("college"), `${id} keeps college open`);
  }
});

test("2025 events ride the projects/community lane; delta reopens work in 2026", () => {
  assert.equal(byId.get("conhacks").event.lane, "projects");
  assert.equal(byId.get("gdg").event.branch, "community/gdg");
  assert.equal(byId.get("gdg").event.lane, "projects");

  const delta = byId.get("delta");
  assert.equal(delta.event.kind, "fork");
  assert.equal(delta.event.branch, "work/delta");
  assert.ok(delta.activeLanes.includes("work"));
  assert.ok(delta.activeLanes.includes("college"), "college still runs parallel to the co-op");
});

test("HEAD row has every lane open and no row exceeds the lane count", () => {
  assert.deepEqual(
    [...byId.get("head").activeLanes].sort(),
    LANES.map((lane) => lane.id).sort()
  );
  for (const row of rows) {
    assert.ok(row.activeLanes.length <= LANES.length);
    assert.ok(row.activeLanes.includes(row.event.lane));
    assert.ok(laneIndex(row.event.lane) >= 0);
  }
});

test("descriptions are derived from src/data.ts, not duplicated", () => {
  for (const event of HISTORY_EVENTS) {
    if (!event.sourceOrg) continue;
    assert.equal(event.description, undefined, `${event.id} must not copy its description`);
    assert.ok(
      dataTs.includes(`org: "${event.sourceOrg}"`),
      `src/data.ts has a timeline entry for ${event.sourceOrg}`
    );
  }
  assert.match(experienceTsx, /timeline\.find\(\(item\) => item\.org === sourceOrg\)/);
});

test("the tree lives on the home page Experience section, accessibly", () => {
  assert.match(experienceTsx, /<section id="experience"/);
  assert.match(experienceTsx, /<SectionHeading/);
  assert.match(experienceTsx, /https:\/\/www\.linkedin\.com\/in\/rodrigo-pichara-a6202a27b\//);
  assert.match(experienceTsx, /<ol className="ht-rows" role="list">/);
  assert.match(experienceTsx, /className="ht-graph" aria-hidden="true"/);
  assert.match(experienceTsx, /data-reveal/);
  assert.doesNotMatch(experienceTsx, /to="\/timeline"/);
});
