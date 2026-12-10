import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { domAnimation, LazyMotion, MotionConfig } from "motion/react";
import { li as MotionListItem } from "motion/react-m";
import { Link } from "react-router-dom";

import MatrixRain from "../components/MatrixRain";
import { projects, timeline } from "../data";
import {
  TIMELINE_FILTERS,
  filterTimelineEntries,
  normalizeTimelineEntries,
  type TimelineEntry,
  type TimelineFilter
} from "./data";
import { layoutGraphRows, type GraphSegment } from "./graph";
import "./timeline.css";

/** Width of one graph lane, in px. Keep in sync with the node geometry. */
const LANE_WIDTH = 28;
/** Node centre, in px from the top of its row. Matches --tl-node. */
const NODE_Y = 26;

function laneCenter(lane: number): number {
  return LANE_WIDTH / 2 + lane * LANE_WIDTH;
}

export default function TimelinePage() {
  const mainRef = useRef<HTMLElement>(null);
  const [filter, setFilter] = useState<TimelineFilter>("all");

  const { entries, unplacedProjects } = useMemo(
    () => normalizeTimelineEntries(timeline, projects),
    []
  );
  const visibleEntries = useMemo(
    () => filterTimelineEntries(entries, filter),
    [entries, filter]
  );
  const rows = useMemo(() => layoutGraphRows(visibleEntries), [visibleEntries]);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Career Timeline | Pichara.io";
    return () => {
      document.title = previousTitle;
    };
  }, []);

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    const main = mainRef.current;
    if (main && !main.contains(document.activeElement))
      main.focus({ preventScroll: true });
  }, []);

  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <div className="tl-root relative isolate min-h-dvh bg-[#030a07] text-emerald-50">
          <div className="tl-rain" aria-hidden="true">
            <MatrixRain enabled />
          </div>
          <main
            ref={mainRef}
            tabIndex={-1}
            className="tl-main relative mx-auto w-full max-w-[76rem] px-4 pb-12 pt-5 sm:px-8 sm:pt-7 lg:px-10"
          >
        <nav
          aria-label="Timeline navigation"
          className="flex items-center justify-between gap-3 border-b border-emerald-300/15 pb-4"
        >
          <Link to="/#experience" className="tl-back">
            <span aria-hidden="true">←</span> Back to Experience
          </Link>
          <Link to="/" className="tl-wordmark">
            Pichara.io
          </Link>
        </nav>

        <header className="tl-hero">
          <p className="tl-eyebrow">THE JOURNEY · GIT LOG</p>
          <h1>
            Career <span>timeline</span>
          </h1>
          <p>
            Work, study and projects, drawn like a <code>git log --graph</code>.
            The main line is the career path — side branches fork off for study
            and projects, then merge back.
          </p>
          <ul className="tl-legend" aria-label="Graph legend">
            <li>
              <span className="tl-legend-dot tl-dot--work" aria-hidden="true" />
              Work — main line
            </li>
            <li>
              <span className="tl-legend-dot tl-dot--project" aria-hidden="true" />
              Project — side branch
            </li>
            <li>
              <span className="tl-legend-dot tl-dot--study" aria-hidden="true" />
              Study — side branch
            </li>
          </ul>
        </header>

        <div
          className="tl-filters"
          role="group"
          aria-label="Filter timeline by type"
        >
          {TIMELINE_FILTERS.map((option) => {
            const count = filterTimelineEntries(entries, option.id).length;
            return (
              <button
                key={option.id}
                type="button"
                className="tl-chip"
                aria-pressed={filter === option.id}
                onClick={() => setFilter(option.id)}
              >
                {option.label}{" "}
                <span className="tl-chip-count" aria-hidden="true">
                  {count}
                </span>
              </button>
            );
          })}
        </div>
        <p className="tl-count" aria-live="polite">
          Showing {visibleEntries.length} of {entries.length} entries
        </p>

        {rows.length === 0 ? (
          <p className="tl-empty">No entries match this filter.</p>
        ) : (
          <ol className="tl-list">
            {rows.map((row) => (
              <MotionListItem
                key={row.entry.id}
                className="tl-row"
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{ duration: 0.45, ease: "easeOut" }}
              >
                <div
                  className="tl-graph"
                  style={{ width: row.laneCount * LANE_WIDTH }}
                  aria-hidden="true"
                >
                  {row.segments.map((segment) => (
                    <GraphSegmentLines
                      key={`${segment.branch}-${segment.lane}`}
                      segment={segment}
                    />
                  ))}
                  <span
                    className={`tl-node tl-node--${row.entry.type}${
                      row.entry.ongoing ? " tl-node--ongoing" : ""
                    }`}
                    style={{
                      left: laneCenter(row.lane),
                      top: NODE_Y
                    }}
                  />
                </div>
                <TimelineEntryContent entry={row.entry} />
              </MotionListItem>
            ))}
          </ol>
        )}

        {unplacedProjects.length > 0 && (
          <section className="tl-unplaced" aria-labelledby="tl-unplaced-heading">
            <h2 id="tl-unplaced-heading">Not on the graph</h2>
            <p>
              These projects have no dated event to branch from, so they are not
              placed on the timeline. They live in the Projects section instead.
            </p>
            <ul>
              {unplacedProjects.map((project) => (
                <li key={project.name}>
                  {project.internal ? (
                    <Link to={project.link}>{project.name}</Link>
                  ) : (
                    <a href={project.link} target="_blank" rel="noreferrer">
                      {project.name} <span aria-hidden="true">↗</span>
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
        </div>
      </MotionConfig>
    </LazyMotion>
  );
}

function GraphSegmentLines({ segment }: { segment: GraphSegment }) {
  const center = laneCenter(segment.lane);
  const width = segment.lane * LANE_WIDTH;
  return (
    <>
      {segment.lineTop && (
        <span
          className={`tl-seg tl-seg--${segment.type}`}
          style={{ left: center, top: 0, height: NODE_Y }}
        />
      )}
      {segment.lineBottom && (
        <span
          className={`tl-seg tl-seg--${segment.type}`}
          style={{ left: center, top: NODE_Y, bottom: 0 }}
        />
      )}
      {segment.fork && (
        <svg
          className={`tl-curve tl-curve--${segment.type}`}
          style={{ left: laneCenter(0), top: 0 }}
          width={width}
          height={NODE_Y}
          viewBox={`0 0 ${width} ${NODE_Y}`}
        >
          <path d={`M 0 1 C 0 19, ${width} 7, ${width} ${NODE_Y - 1}`} />
        </svg>
      )}
      {segment.merge && (
        <svg
          className={`tl-curve tl-curve--${segment.type}`}
          style={{ left: laneCenter(0), top: NODE_Y }}
          width={width}
          height={NODE_Y}
          viewBox={`0 0 ${width} ${NODE_Y}`}
        >
          <path d={`M ${width} 1 C ${width} 19, 0 7, 0 ${NODE_Y - 1}`} />
        </svg>
      )}
    </>
  );
}

function TimelineEntryContent({ entry }: { entry: TimelineEntry }) {
  const title = entry.link ? (
    entry.internal ? (
      <Link to={entry.link}>{entry.title}</Link>
    ) : (
      <a href={entry.link} target="_blank" rel="noreferrer">
        {entry.title}
      </a>
    )
  ) : (
    entry.title
  );
  return (
    <article className="tl-content">
      {entry.period && (
        <p className="tl-period">
          {entry.period}
          {entry.ongoing && <span className="tl-now">● Now</span>}
        </p>
      )}
      <span className="tl-type">
        {entry.type === "work"
          ? "Work"
          : entry.type === "project"
            ? "Project"
            : "Study"}
        {entry.type !== "work" ? ` · ${entry.branch}` : ""}
      </span>
      <h3>{title}</h3>
      <p className="tl-org">
        {entry.org} <span aria-hidden="true">·</span> {entry.location}
      </p>
      <p className="tl-desc">{entry.description}</p>
      {entry.stack.length > 0 && (
        <ul className="tl-stack" aria-label="Technologies">
          {entry.stack.map((tech) => (
            <li key={tech}>{tech}</li>
          ))}
        </ul>
      )}
      {entry.link && (
        <p>
          {entry.internal ? (
            <Link to={entry.link} className="tl-project-link">
              View project <span aria-hidden="true">→</span>
            </Link>
          ) : (
            <a
              href={entry.link}
              target="_blank"
              rel="noreferrer"
              className="tl-project-link"
            >
              View project <span aria-hidden="true">↗</span>
            </a>
          )}
        </p>
      )}
    </article>
  );
}
