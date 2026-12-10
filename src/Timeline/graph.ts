/**
 * Git-graph layout, derived purely from the normalized entries.
 *
 * The layout answers, for each row: which lane its node sits on, which
 * branch lines run through the row, and where a branch forks off the main
 * line or merges back into it. Nothing is hardcoded to the current data:
 * add an entry with a new `branch` and it gets a lane, a fork and a merge
 * with no component change.
 *
 * Lane assignment (like a real git log graph): the main branch is always
 * lane 0 and always drawn as a trunk, even when the current filter hides
 * every work entry. A side branch takes the lowest free lane — a lane frees
 * up once the branch occupying it has merged back — so non-overlapping
 * branches share a lane and the graph stays narrow.
 */

import type { TimelineBranch, TimelineEntry } from "./data.ts";
import { MAIN_BRANCH } from "./data.ts";

export type GraphSegment = {
  lane: number;
  branch: string;
  type: TimelineBranch;
  /** Straight line from the top of the row down to the node. */
  lineTop: boolean;
  /** Straight line from the node down to the bottom of the row. */
  lineBottom: boolean;
  /** Fork curve: main line at the top of the row curving to the node. */
  fork: boolean;
  /** Merge curve: node curving back to the main line below it. */
  merge: boolean;
};

export type GraphRowLayout = {
  entry: TimelineEntry;
  lane: number;
  segments: GraphSegment[];
  laneCount: number;
};

type BranchRange = {
  first: number;
  last: number;
  type: TimelineBranch;
};

export function layoutGraphRows(entries: TimelineEntry[]): GraphRowLayout[] {
  const ranges = new Map<string, BranchRange>();
  entries.forEach((entry, index) => {
    const range = ranges.get(entry.branch);
    if (range) {
      range.last = index;
    } else {
      ranges.set(entry.branch, { first: index, last: index, type: entry.type });
    }
  });

  // Lanes, in order of first appearance. Main is lane 0; a side branch takes
  // the lowest lane whose previous occupant has already merged back.
  const lanes = new Map<string, number>([[MAIN_BRANCH, 0]]);
  const laneOccupiedUntil: number[] = [];
  for (const [branch, range] of ranges) {
    if (branch === MAIN_BRANCH) continue;
    let lane = 1;
    while (
      laneOccupiedUntil[lane - 1] !== undefined &&
      laneOccupiedUntil[lane - 1] >= range.first
    ) {
      lane += 1;
    }
    lanes.set(branch, lane);
    laneOccupiedUntil[lane - 1] = range.last;
  }
  const laneCount = Math.max(1, ...lanes.values()) + 1;

  return entries.map((entry, index) => {
    const segments: GraphSegment[] = [
      {
        lane: 0,
        branch: MAIN_BRANCH,
        type: "work",
        lineTop: true,
        // The trunk stops at the last node instead of dangling below it.
        lineBottom: index < entries.length - 1,
        fork: false,
        merge: false
      }
    ];
    for (const [branch, range] of ranges) {
      if (branch === MAIN_BRANCH) continue;
      if (index < range.first || index > range.last) continue;
      const startsHere = index === range.first;
      const endsHere = index === range.last;
      segments.push({
        lane: lanes.get(branch) ?? 1,
        branch,
        type: range.type,
        lineTop: !startsHere,
        lineBottom: !endsHere,
        fork: startsHere,
        merge: endsHere
      });
    }
    segments.sort((a, b) => a.lane - b.lane);
    return {
      entry,
      lane: lanes.get(entry.branch) ?? 0,
      segments,
      laneCount
    };
  });
}
