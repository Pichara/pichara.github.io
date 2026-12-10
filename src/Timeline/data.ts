/**
 * Timeline data — the single source of truth for the /timeline git-graph page.
 *
 * This module is pure: it takes the portfolio data (`timeline` and `projects`
 * from `src/data.ts`) and normalizes it into one unified entry list that the
 * graph renders from. It imports nothing at runtime, so it stays testable
 * with the Node test runner (which cannot resolve the SVG imports in
 * `src/data.ts`). The page component (`index.tsx`) passes the real arrays in;
 * tests pass fixtures.
 *
 * One-edit rule: adding or changing a timeline entry means editing one data
 * entry only — the `timeline` array in `src/data.ts` for career entries, or
 * the `projects` array plus one line in `PROJECT_ANCHORS` below for a project
 * node. The graph layout (lanes, forks, merges) is derived from the entries'
 * branch info by `graph.ts`, never hardcoded in the component.
 *
 * Mapping (owner direction, 2026-12-10):
 * - work = timeline entries of type `work` / `leadership` → main line.
 * - study = timeline entries of type `education` / `certification` → a
 *   `study/<slug>` side branch each.
 * - project = entries from the `projects` array, placed as a node on the
 *   branch of the timeline event they belong to (see `PROJECT_ANCHORS`).
 *   Projects have no dates in the data, so a project node carries no period
 *   and sits immediately after its anchor node. A project with no anchor is
 *   NOT placed on the graph — it is returned in `unplacedProjects` instead
 *   of being guessed at.
 * - The ConHacks 2025 award entry and the ConHacks project are the same
 *   event: the award entry is the anchor node of the `project/conhacks`
 *   branch and the project node hangs off it. It is never listed twice.
 *
 * Technologies are included only where the source data provides them: the
 * `stack` of a `projects` entry, or concrete technologies named in a
 * timeline entry's own description (see `TECH_BY_TITLE`). Where the data has
 * none, the field is an empty array — never invented.
 */

export type TimelineBranch = "work" | "project" | "study";
export type TimelineFilter = "all" | TimelineBranch;

/** Shape of one entry of the `timeline` array in `src/data.ts`. */
export type TimelineSourceEntry = {
  title: string;
  org: string;
  location: string;
  period: string;
  description: string;
  type: string;
};

/** Shape of one entry of the `projects` array in `src/data.ts`. */
export type ProjectSourceEntry = {
  name: string;
  description: string;
  stack: string[];
  link: string;
  internal?: boolean;
};

/** One node on the git graph. */
export type TimelineEntry = {
  id: string;
  title: string;
  org: string;
  location: string;
  /** Empty for project nodes: the `projects` array has no dates. */
  period: string;
  description: string;
  type: TimelineBranch;
  /** Git branch the node sits on: "main", "study/<slug>", "project/<slug>". */
  branch: string;
  /** Technologies, only where the source data provides them. */
  stack: string[];
  /** Project link, when this node comes from the `projects` array. */
  link?: string;
  /** True when `link` is an internal app route (same tab, no target _blank). */
  internal?: boolean;
  /** True when the period contains "Present". */
  ongoing: boolean;
  /** Parsed start of the period, for newest-first ordering. */
  sortYear: number;
  sortMonth: number;
};

export const MAIN_BRANCH = "main";

export const TIMELINE_FILTERS: Array<{ id: TimelineFilter; label: string }> = [
  { id: "all", label: "All" },
  { id: "work", label: "Work" },
  { id: "project", label: "Project" },
  { id: "study", label: "Study" }
];

/**
 * Which graph bucket a raw timeline `type` belongs to. The data uses
 * work / leadership / education / certification / award — NOT the
 * "work / project / study" filter set an old todo note suggested.
 */
const TYPE_TO_BRANCH: Record<string, TimelineBranch> = {
  work: "work",
  leadership: "work",
  education: "study",
  certification: "study",
  award: "project"
};

/**
 * Project name → title of the timeline entry it branches off. A project not
 * listed here has no clearly related timeline event and is left unplaced
 * (see `unplacedProjects`) instead of being guessed at.
 *
 * - "Sistema VidaViva" is the patient/materials registration system built
 *   during the Vida Viva Python Developer role (same name, same domain,
 *   same stack) — it branches off that role.
 * - The ConHacks project is the work that won the ConHacks 2025 award.
 */
const PROJECT_ANCHORS: Record<string, string> = {
  "ConHacks 2025 – AI Lab Report Analyzer": "ConHacks 2025 – 2nd Place",
  "Sistema VidaViva": "Python Developer"
};

/**
 * Concrete technologies named in a timeline entry's own description.
 * Only entries whose description names a specific technology are listed;
 * vague mentions ("Google technologies") do not count.
 */
const TECH_BY_TITLE: Record<string, string[]> = {
  "IS Programmer · Full-Stack Developer (Co-op)": ["C#", "WPF"],
  "Python Developer": ["Python"]
};

const MONTHS: Record<string, number> = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12
};

/**
 * Parse the start of a period such as "May 2026 – Present" or "2025".
 * A year-only period has no month in the data, so it sorts as January of
 * that year; ties keep source order. Returns { year: 0, month: 0 } when the
 * period cannot be parsed at all (sorts last).
 */
export function parsePeriodStart(period: string): {
  year: number;
  month: number;
} {
  const monthYear = period.match(/([A-Za-z]+)\s+(\d{4})/);
  if (monthYear) {
    const month = MONTHS[monthYear[1].toLowerCase()];
    if (month !== undefined) {
      return { year: Number(monthYear[2]), month };
    }
  }
  const yearOnly = period.match(/(\d{4})/);
  if (yearOnly) return { year: Number(yearOnly[1]), month: 1 };
  return { year: 0, month: 0 };
}

function slugWord(value: string): string {
  const word = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(" ")[0];
  return word ?? "entry";
}

function slug(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function entryId(title: string, org: string): string {
  return slug(`${org} ${title}`);
}

export type NormalizedTimeline = {
  /** Unified entries, newest first, project nodes right after their anchor. */
  entries: TimelineEntry[];
  /** Projects with no anchor — not placed on the graph, flagged, not guessed. */
  unplacedProjects: ProjectSourceEntry[];
};

export function normalizeTimelineEntries(
  timeline: TimelineSourceEntry[],
  projects: ProjectSourceEntry[]
): NormalizedTimeline {
  const mapped: TimelineEntry[] = timeline.map((item) => {
    const type = TYPE_TO_BRANCH[item.type] ?? "work";
    const branch =
      type === "work"
        ? MAIN_BRANCH
        : type === "study"
          ? `study/${slugWord(item.org)}`
          : `project/${slugWord(item.title)}`;
    const start = parsePeriodStart(item.period);
    return {
      id: entryId(item.title, item.org),
      title: item.title,
      org: item.org,
      location: item.location,
      period: item.period,
      description: item.description,
      type,
      branch,
      stack: TECH_BY_TITLE[item.title] ?? [],
      ongoing: item.period.includes("Present"),
      sortYear: start.year,
      sortMonth: start.month
    };
  });

  // Newest first; stable — ties (e.g. two year-only 2025 entries) keep
  // source order.
  const ordered = mapped
    .map((entry, index) => ({ entry, index }))
    .sort((a, b) => {
      if (b.entry.sortYear !== a.entry.sortYear)
        return b.entry.sortYear - a.entry.sortYear;
      if (b.entry.sortMonth !== a.entry.sortMonth)
        return b.entry.sortMonth - a.entry.sortMonth;
      return a.index - b.index;
    })
    .map(({ entry }) => entry);

  const unplacedProjects: ProjectSourceEntry[] = [];
  for (const project of projects) {
    const anchorTitle = PROJECT_ANCHORS[project.name];
    const anchorIndex = anchorTitle
      ? ordered.findIndex((entry) => entry.title === anchorTitle)
      : -1;
    if (anchorIndex === -1) {
      unplacedProjects.push(project);
      continue;
    }
    const anchor = ordered[anchorIndex];
    // A project anchored to a project-type entry (the ConHacks award) shares
    // that entry's branch. A project anchored to a main-line entry gets its
    // own side branch forking off main at its row — it must never render as
    // a work node on the main line.
    const branch =
      anchor.type === "project"
        ? anchor.branch
        : `project/${slug(project.name)}`;
    const projectEntry: TimelineEntry = {
      id: entryId(project.name, anchor.org),
      title: project.name,
      org: anchor.org,
      location: anchor.location,
      period: "",
      description: project.description,
      type: "project",
      branch,
      stack: [...project.stack],
      link: project.link,
      internal: project.internal,
      ongoing: false,
      sortYear: anchor.sortYear,
      sortMonth: anchor.sortMonth
    };
    // Immediately after its anchor — never before it, never elsewhere.
    ordered.splice(anchorIndex + 1, 0, projectEntry);
  }

  return { entries: ordered, unplacedProjects };
}

export function filterTimelineEntries(
  entries: TimelineEntry[],
  filter: TimelineFilter
): TimelineEntry[] {
  if (filter === "all") return [...entries];
  return entries.filter((entry) => entry.type === filter);
}
