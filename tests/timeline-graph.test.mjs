import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import {
  filterTimelineEntries,
  normalizeTimelineEntries,
  parsePeriodStart
} from "../src/Timeline/data.ts";
import { layoutGraphRows } from "../src/Timeline/graph.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dataTs = readFileSync(join(root, "src", "data.ts"), "utf8");
const mainTsx = readFileSync(join(root, "src", "main.tsx"), "utf8");
const experienceTsx = readFileSync(
  join(root, "src", "components", "Experience.tsx"),
  "utf8"
);
const timelineTsx = readFileSync(
  join(root, "src", "Timeline", "index.tsx"),
  "utf8"
);

// Fixtures mirror the real `timeline` and `projects` arrays in src/data.ts
// (titles, orgs, periods and types copied exactly; descriptions shortened
// where the logic under test does not depend on them). The real arrays cannot
// be imported here — src/data.ts imports SVGs, which Node cannot resolve.
const TIMELINE_FIXTURE = [
  {
    title: "IS Programmer · Full-Stack Developer (Co-op)",
    org: "Delta Elevator Co Ltd",
    location: "Kitchener, Ontario",
    period: "May 2026 – Present",
    description:
      "Develop and maintain internal business applications with C# and WPF.",
    type: "work"
  },
  {
    title: "Executive Team Lead",
    org: "Google Developer Group",
    location: "Waterloo, ON",
    period: "Oct 2025 – Present",
    description: "Create and coordinate workshops and hackathons.",
    type: "leadership"
  },
  {
    title: "Python Developer",
    org: "Vida Viva",
    location: "Brazil",
    period: "Jan 2023 – Jun 2023",
    description: "Built a patient and materials registration system using Python.",
    type: "work"
  },
  {
    title: "Software Engineering Technology",
    org: "Conestoga College",
    location: "Ontario, Canada",
    period: "Sep 2024 – Apr 2028",
    description: "Three-year Ontario College Advanced Diploma.",
    type: "education"
  },
  {
    title: "PentesterLab Recon Badge",
    org: "PentesterLab",
    location: "Credential ID PTLR2906",
    period: "2025",
    description: "Earned the Recon badge.",
    type: "certification"
  },
  {
    title: "ConHacks 2025 – 2nd Place",
    org: "ConHacks",
    location: "Waterloo, ON",
    period: "2025",
    description: "Placed 2nd for an AI lab report analyzer.",
    type: "award"
  }
];

const PROJECTS_FIXTURE = [
  {
    name: "Pichara Diagram Studio",
    description: "Browser-based diagram editor.",
    stack: ["React", "TypeScript", "React Flow"],
    link: "/diagram",
    internal: true
  },
  {
    name: "Games",
    description: "Play Snake, 2048, Tetris, Memory, and Typing Test.",
    stack: ["React", "TypeScript", "LocalStorage"],
    link: "/Games",
    internal: true
  },
  {
    name: "CyberToolKit",
    description: "Defensive and offensive pentesting desktop app.",
    stack: ["Electron", "TypeScript", "C#", "Python"],
    link: "/cybertoolkit",
    internal: true
  },
  {
    name: "Sistema VidaViva",
    description: "Desktop platform for patient registration.",
    stack: ["Python", "Kivy", "Local storage"],
    link: "https://github.com/Pichara/Sistema-VidaViva"
  },
  {
    name: "AutoHighlights",
    description: "Automated Twitch highlights pipeline.",
    stack: ["Python", "Playwright", "Selenium", "MoviePy"],
    link: "https://github.com/Pichara/AutoHighlights"
  },
  {
    name: "ConHacks 2025 – AI Lab Report Analyzer",
    description: "Hackathon web app that analyzes lab report images.",
    stack: ["C#", "Blazor", "OpenAI"],
    link: "https://github.com/Pichara/ConHacks-2025"
  }
];

function normalized() {
  return normalizeTimelineEntries(TIMELINE_FIXTURE, PROJECTS_FIXTURE);
}

test("parsePeriodStart reads month-year and year-only periods", () => {
  assert.deepEqual(parsePeriodStart("May 2026 – Present"), {
    year: 2026,
    month: 5
  });
  assert.deepEqual(parsePeriodStart("Oct 2025 – Present"), {
    year: 2025,
    month: 10
  });
  assert.deepEqual(parsePeriodStart("Jan 2023 – Jun 2023"), {
    year: 2023,
    month: 1
  });
  // Year-only periods have no month in the data: they sort as January.
  assert.deepEqual(parsePeriodStart("2025"), { year: 2025, month: 1 });
  assert.deepEqual(parsePeriodStart("sometime"), { year: 0, month: 0 });
});

test("entries order newest first, project nodes right after their anchor", () => {
  const { entries } = normalized();
  assert.deepEqual(
    entries.map((entry) => entry.title),
    [
      "IS Programmer · Full-Stack Developer (Co-op)",
      "Executive Team Lead",
      "PentesterLab Recon Badge",
      "ConHacks 2025 – 2nd Place",
      "ConHacks 2025 – AI Lab Report Analyzer",
      "Software Engineering Technology",
      "Python Developer",
      "Sistema VidaViva"
    ]
  );
});

test("raw types map to the real work / project / study buckets", () => {
  const { entries } = normalized();
  const byTitle = new Map(entries.map((entry) => [entry.title, entry]));
  assert.equal(byTitle.get("IS Programmer · Full-Stack Developer (Co-op)").type, "work");
  assert.equal(byTitle.get("Executive Team Lead").type, "work");
  assert.equal(byTitle.get("Python Developer").type, "work");
  assert.equal(byTitle.get("Software Engineering Technology").type, "study");
  assert.equal(byTitle.get("PentesterLab Recon Badge").type, "study");
  // The award is the anchor of the ConHacks project branch, not a work node.
  assert.equal(byTitle.get("ConHacks 2025 – 2nd Place").type, "project");
  assert.equal(byTitle.get("ConHacks 2025 – 2nd Place").branch, "project/conhacks");
  assert.equal(byTitle.get("Software Engineering Technology").branch, "study/conestoga");
  assert.equal(byTitle.get("PentesterLab Recon Badge").branch, "study/pentesterlab");
  for (const title of [
    "IS Programmer · Full-Stack Developer (Co-op)",
    "Executive Team Lead",
    "Python Developer"
  ]) {
    assert.equal(byTitle.get(title).branch, "main");
  }
});

test("ConHacks is listed once: award node anchors the project node", () => {
  const { entries } = normalized();
  const award = entries.filter((entry) => entry.title === "ConHacks 2025 – 2nd Place");
  assert.equal(award.length, 1, "the award must appear exactly once");
  const project = entries.find(
    (entry) => entry.title === "ConHacks 2025 – AI Lab Report Analyzer"
  );
  assert.ok(project, "the ConHacks project node is missing");
  assert.equal(project.branch, award[0].branch, "project shares the award branch");
  assert.equal(project.period, "", "projects have no dates in the data");
  assert.equal(project.link, "https://github.com/Pichara/ConHacks-2025");
  assert.deepEqual(project.stack, ["C#", "Blazor", "OpenAI"]);
  assert.equal(
    entries.indexOf(project),
    entries.indexOf(award[0]) + 1,
    "project node sits immediately after its anchor"
  );
});

test("Sistema VidaViva branches off the Vida Viva role on its own branch", () => {
  const { entries } = normalized();
  const project = entries.find((entry) => entry.title === "Sistema VidaViva");
  assert.ok(project, "the Sistema VidaViva project node is missing");
  assert.equal(project.branch, "project/sistema-vidaviva");
  assert.notEqual(project.branch, "main", "a project must never sit on the main line");
  const role = entries.find((entry) => entry.title === "Python Developer");
  assert.equal(entries.indexOf(project), entries.indexOf(role) + 1);
});

test("projects with no anchor are flagged, not placed or guessed", () => {
  const { entries, unplacedProjects } = normalized();
  assert.deepEqual(
    unplacedProjects.map((project) => project.name),
    ["Pichara Diagram Studio", "Games", "CyberToolKit", "AutoHighlights"]
  );
  for (const name of unplacedProjects.map((project) => project.name)) {
    assert.equal(
      entries.filter((entry) => entry.title === name).length,
      0,
      `${name} must not appear on the graph`
    );
  }
});

test("ongoing entries are the two with Present in the period", () => {
  const { entries } = normalized();
  const ongoing = entries.filter((entry) => entry.ongoing).map((entry) => entry.title);
  assert.deepEqual(ongoing, [
    "IS Programmer · Full-Stack Developer (Co-op)",
    "Executive Team Lead"
  ]);
});

test("stack is included only where the source data provides it", () => {
  const { entries } = normalized();
  const byTitle = new Map(entries.map((entry) => [entry.title, entry]));
  assert.deepEqual(byTitle.get("IS Programmer · Full-Stack Developer (Co-op)").stack, [
    "C#",
    "WPF"
  ]);
  assert.deepEqual(byTitle.get("Python Developer").stack, ["Python"]);
  for (const title of [
    "Executive Team Lead",
    "Software Engineering Technology",
    "PentesterLab Recon Badge",
    "ConHacks 2025 – 2nd Place"
  ]) {
    assert.deepEqual(byTitle.get(title).stack, [], `${title} has no named stack`);
  }
});

test("filters count work / project / study from the real buckets", () => {
  const { entries } = normalized();
  assert.equal(filterTimelineEntries(entries, "all").length, 8);
  assert.equal(filterTimelineEntries(entries, "work").length, 3);
  assert.equal(filterTimelineEntries(entries, "project").length, 3);
  assert.equal(filterTimelineEntries(entries, "study").length, 2);
  assert.deepEqual(
    filterTimelineEntries(entries, "study").map((entry) => entry.title),
    ["PentesterLab Recon Badge", "Software Engineering Technology"]
  );
});

test("graph layout: main lane 0, non-overlapping side branches share lane 1", () => {
  const { entries } = normalized();
  const rows = layoutGraphRows(entries);
  assert.equal(rows.length, 8);
  assert.ok(rows.every((row) => row.laneCount === 2), "graph stays two lanes wide");
  const byTitle = new Map(rows.map((row) => [row.entry.title, row]));
  assert.equal(byTitle.get("IS Programmer · Full-Stack Developer (Co-op)").lane, 0);
  assert.equal(byTitle.get("Executive Team Lead").lane, 0);
  assert.equal(byTitle.get("Python Developer").lane, 0);
  for (const title of [
    "PentesterLab Recon Badge",
    "ConHacks 2025 – 2nd Place",
    "ConHacks 2025 – AI Lab Report Analyzer",
    "Software Engineering Technology",
    "Sistema VidaViva"
  ]) {
    assert.equal(byTitle.get(title).lane, 1, `${title} must sit on lane 1`);
  }
  // The trunk runs through every row, even rows whose node is on a branch.
  for (const row of rows) {
    assert.equal(row.segments[0].lane, 0, "first segment is the trunk");
    assert.equal(row.segments[0].branch, "main");
  }
});

test("graph layout: fork on a branch start, merge on its end", () => {
  const { entries } = normalized();
  const rows = layoutGraphRows(entries);
  const segmentFor = (row, branch) =>
    row.segments.find((segment) => segment.branch === branch);
  const pentester = rows.find(
    (row) => row.entry.title === "PentesterLab Recon Badge"
  );
  const pentesterSeg = segmentFor(pentester, "study/pentesterlab");
  assert.equal(pentesterSeg.fork, true, "single-node branch forks on its row");
  assert.equal(pentesterSeg.merge, true, "single-node branch merges on its row");
  assert.equal(pentesterSeg.lineTop, false);
  assert.equal(pentesterSeg.lineBottom, false);

  const award = rows.find((row) => row.entry.title === "ConHacks 2025 – 2nd Place");
  const awardSeg = segmentFor(award, "project/conhacks");
  assert.equal(awardSeg.fork, true, "branch starts at the award node");
  assert.equal(awardSeg.merge, false, "branch continues to the project node");
  assert.equal(awardSeg.lineBottom, true);

  const project = rows.find(
    (row) => row.entry.title === "ConHacks 2025 – AI Lab Report Analyzer"
  );
  const projectSeg = segmentFor(project, "project/conhacks");
  assert.equal(projectSeg.fork, false);
  assert.equal(projectSeg.merge, true, "branch merges back after the project node");
  assert.equal(projectSeg.lineTop, true);

  // The trunk stops at the last node instead of dangling below it.
  assert.equal(rows.at(-1).segments[0].lineBottom, false);
  assert.equal(rows[0].segments[0].lineBottom, true);
});

test("graph layout: filtered to study only, the trunk is still drawn", () => {
  const { entries } = normalized();
  const rows = layoutGraphRows(filterTimelineEntries(entries, "study"));
  assert.equal(rows.length, 2);
  for (const row of rows) {
    assert.equal(row.segments[0].branch, "main");
    assert.equal(row.segments[0].lineTop, true);
    assert.equal(row.segments.length, 2, "trunk + one side branch");
  }
});

test("graph layout: overlapping branches take distinct lanes", () => {
  const overlapping = [
    { title: "A1", org: "A", location: "", period: "2026", description: "", type: "work", branch: "main", stack: [], ongoing: false, sortYear: 2026, sortMonth: 1, id: "a1" },
    { title: "B1", org: "B", location: "", period: "2025", description: "", type: "study", branch: "study/b", stack: [], ongoing: false, sortYear: 2025, sortMonth: 1, id: "b1" },
    { title: "C1", org: "C", location: "", period: "2025", description: "", type: "project", branch: "project/c", stack: [], ongoing: false, sortYear: 2025, sortMonth: 1, id: "c1" },
    { title: "B2", org: "B", location: "", period: "2024", description: "", type: "study", branch: "study/b", stack: [], ongoing: false, sortYear: 2024, sortMonth: 1, id: "b2" },
    { title: "C2", org: "C", location: "", period: "2024", description: "", type: "project", branch: "project/c", stack: [], ongoing: false, sortYear: 2024, sortMonth: 1, id: "c2" }
  ];
  const rows = layoutGraphRows(overlapping);
  assert.equal(rows[1].lane, 1, "first side branch takes lane 1");
  assert.equal(rows[2].lane, 2, "overlapping second branch takes lane 2");
  assert.equal(rows[3].lane, 1, "branch B keeps lane 1");
  assert.equal(rows[4].lane, 2, "branch C keeps lane 2");
  assert.ok(rows.every((row) => row.laneCount === 3));
});

test("the /timeline route is lazy-loaded in main.tsx", () => {
  assert.match(mainTsx, /lazy\(\(\) => import\("\.\/Timeline"\)\)/);
  assert.match(mainTsx, /path="\/timeline"/);
});

test("the Experience section links to the full timeline page", () => {
  assert.match(experienceTsx, /to="\/timeline"/);
  assert.match(experienceTsx, /View the full timeline/);
});

test("the page reads its entries from src/data.ts, it does not duplicate them", () => {
  assert.match(timelineTsx, /import \{ projects, timeline \} from "\.\.\/data"/);
  assert.match(timelineTsx, /normalizeTimelineEntries\(timeline, projects\)/);
  assert.doesNotMatch(timelineTsx, /Delta Elevator/, "no entry data hardcoded in the page");
});

test("the page reveals rows on scroll with Motion and respects reduced motion", () => {
  assert.match(timelineTsx, /LazyMotion features=\{domAnimation\}/);
  assert.match(timelineTsx, /MotionConfig reducedMotion="user"/);
  assert.match(timelineTsx, /whileInView=\{\{ opacity: 1, y: 0 \}\}/);
  assert.match(timelineTsx, /viewport=\{\{ once: true/);
  const css = readFileSync(join(root, "src", "Timeline", "timeline.css"), "utf8");
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(css, /\.tl-node--ongoing \{ animation: none; \}/);
});

test("the real data.ts timeline has the six entries the normalization expects", () => {
  for (const type of ["work", "leadership", "education", "certification", "award"]) {
    assert.match(dataTs, new RegExp(`type: "${type}"`), `missing timeline type ${type}`);
  }
  for (const title of [
    "IS Programmer · Full-Stack Developer (Co-op)",
    "Executive Team Lead",
    "Python Developer",
    "Software Engineering Technology",
    "PentesterLab Recon Badge",
    "ConHacks 2025 – 2nd Place"
  ]) {
    assert.ok(dataTs.includes(title), `missing timeline entry ${title}`);
  }
  for (const name of [
    "Pichara Diagram Studio",
    "Games",
    "CyberToolKit",
    "Sistema VidaViva",
    "AutoHighlights",
    "ConHacks 2025 – AI Lab Report Analyzer"
  ]) {
    assert.ok(dataTs.includes(name), `missing project ${name}`);
  }
});
