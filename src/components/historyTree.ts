/**
 * Pure data + layout logic for the git-style history tree rendered by
 * Experience.tsx on the home page.
 *
 * The tree is chronological, oldest at the top (like `git log --graph`
 * flipped). Each event sits on one of four lanes; `fork` events open a
 * lane with a curve from main, `merge` events close a lane back into
 * main. Lanes stay open across rows until merged, so work, college and
 * projects/community visibly run in parallel.
 *
 * Event copy that already exists in src/data.ts is not duplicated here:
 * events with `sourceOrg` pull their description from the matching
 * `timeline` entry at render time. This module stays import-free so the
 * Node test runner can load it directly (src/data.ts imports SVGs).
 */

export type LaneId = "main" | "work" | "college" | "projects";

export type Lane = {
  id: LaneId;
  /** Legend label. */
  label: string;
  color: string;
};

export const LANES: Lane[] = [
  { id: "main", label: "main", color: "#7bff9e" },
  { id: "work", label: "work", color: "#34d399" },
  { id: "college", label: "college", color: "#22d3ee" },
  { id: "projects", label: "projects / community", color: "#fbbf24" }
];

export function laneIndex(lane: LaneId): number {
  return LANES.findIndex((entry) => entry.id === lane);
}

export function laneColor(lane: LaneId): string {
  return LANES[laneIndex(lane)].color;
}

export type HistoryEventKind = "commit" | "fork" | "merge" | "gap" | "head";

export type HistoryEvent = {
  id: string;
  /** Year gutter label, e.g. "2024". */
  year: string;
  lane: LaneId;
  /** Branch chip label, e.g. "work/vida-viva". */
  branch: string;
  kind: HistoryEventKind;
  title: string;
  org?: string;
  period: string;
  /** Inline copy, used when there is no matching src/data.ts entry. */
  description?: string;
  /** Org name of the src/data.ts `timeline` entry to take the description from. */
  sourceOrg?: string;
  /** Still running today — rendered with a pulsing dot. */
  ongoing?: boolean;
};

export const HISTORY_EVENTS: HistoryEvent[] = [
  {
    id: "python-2018",
    year: "2018",
    lane: "main",
    branch: "main",
    kind: "commit",
    title: "Started learning Python",
    period: "2018",
    description:
      "The initial commit. First lines of code, Python fundamentals, and small exercises — years before the first job."
  },
  {
    id: "gap-2019-2021",
    year: "",
    lane: "main",
    branch: "main",
    kind: "gap",
    title: "2019 – 2021",
    period: "2019 – 2021"
  },
  {
    id: "vida-viva",
    year: "2022",
    lane: "work",
    branch: "work/vida-viva",
    kind: "fork",
    title: "Python Developer",
    org: "Vida Viva · Brazil",
    period: "2022 – Jun 2023",
    sourceOrg: "Vida Viva"
  },
  {
    id: "vida-viva-merge",
    year: "2023",
    lane: "main",
    branch: "main",
    kind: "merge",
    title: "Merged work/vida-viva",
    period: "Jun 2023",
    description:
      "End of the Vida Viva chapter — branch merged back into main."
  },
  {
    id: "github-projects",
    year: "2023",
    lane: "projects",
    branch: "projects",
    kind: "fork",
    title: "First projects published on GitHub",
    period: "2023",
    description:
      "Early Python work and experiments pushed out in the open — the projects branch has been running ever since."
  },
  {
    id: "move-to-canada",
    year: "2023",
    lane: "main",
    branch: "main",
    kind: "commit",
    title: "Preparing the move to Canada",
    period: "2023",
    description:
      "Paperwork, planning, and getting ready to start over in a new country."
  },
  {
    id: "conestoga",
    year: "2024",
    lane: "college",
    branch: "college/conestoga",
    kind: "fork",
    title: "Software Engineering Technology",
    org: "Conestoga College · Ontario, Canada",
    period: "Sep 2024 – Apr 2028 (expected)",
    sourceOrg: "Conestoga College",
    ongoing: true
  },
  {
    id: "conhacks",
    year: "2025",
    lane: "projects",
    branch: "projects",
    kind: "commit",
    title: "ConHacks 2025 – 2nd Place",
    org: "ConHacks · Waterloo, ON",
    period: "2025",
    sourceOrg: "ConHacks"
  },
  {
    id: "pentesterlab",
    year: "2025",
    lane: "projects",
    branch: "projects",
    kind: "commit",
    title: "PentesterLab Recon Badge",
    org: "PentesterLab",
    period: "2025",
    sourceOrg: "PentesterLab"
  },
  {
    id: "gdg",
    year: "2025",
    lane: "projects",
    branch: "community/gdg",
    kind: "commit",
    title: "Executive Team Lead",
    org: "Google Developer Group · Waterloo, ON",
    period: "Oct 2025 – Present",
    sourceOrg: "Google Developer Group",
    ongoing: true
  },
  {
    id: "delta",
    year: "2026",
    lane: "work",
    branch: "work/delta",
    kind: "fork",
    title: "IS Programmer · Full-Stack Developer (Co-op)",
    org: "Delta Elevator Co Ltd · Kitchener, Ontario",
    period: "May 2026 – Present",
    sourceOrg: "Delta Elevator Co Ltd",
    ongoing: true
  },
  {
    id: "head",
    year: "2026",
    lane: "main",
    branch: "HEAD → now",
    kind: "head",
    title: "Now — still committing",
    period: "Today",
    description:
      "Work, college, and community running in parallel — all three branches still open.",
    ongoing: true
  }
];

export type HistoryRow = {
  event: HistoryEvent;
  /** Lanes with a vertical line running through this row. */
  activeLanes: LaneId[];
  /** Lane the fork curve comes from, or the lane a merge curve closes. */
  curveFrom: LaneId | null;
};

/**
 * Derives, for every event, which lanes are open during its row.
 * A fork opens its lane at its own dot; a merge closes the merged lane
 * at its dot on main. The merged lane is the most recently opened lane
 * other than main — with this history that is always the work lane.
 */
export function buildHistoryRows(events: HistoryEvent[]): HistoryRow[] {
  const open = new Set<LaneId>(["main"]);
  const rows: HistoryRow[] = [];

  for (const event of events) {
    let curveFrom: LaneId | null = null;

    if (event.kind === "fork") {
      curveFrom = "main";
      open.add(event.lane);
    } else if (event.kind === "merge") {
      const closing = [...open].filter((lane) => lane !== "main").pop();
      if (closing) {
        curveFrom = closing;
      }
    }

    rows.push({ event, activeLanes: [...open], curveFrom });

    if (event.kind === "merge" && curveFrom) {
      open.delete(curveFrom);
    }
  }

  return rows;
}
