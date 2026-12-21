import { timeline } from "../data";
import SectionHeading from "./SectionHeading";
import {
  HISTORY_EVENTS,
  LANES,
  buildHistoryRows,
  laneColor,
  laneIndex,
  type HistoryRow,
  type LaneId
} from "./historyTree";

/** Vertical centre of a row's commit dot, in px from the row top. */
const DOT_Y = 26;

function descriptionFor(row: HistoryRow): string | undefined {
  const { description, sourceOrg } = row.event;
  if (description) return description;
  return timeline.find((item) => item.org === sourceOrg)?.description;
}

/** Fork/merge curve from the top of the row down to the commit dot. */
function Curve({ from, to }: { from: LaneId; to: LaneId }) {
  const x1 = laneIndex(from) + 0.5;
  const x2 = laneIndex(to) + 0.5;
  return (
    <svg
      className="ht-curve"
      viewBox={`0 0 ${LANES.length} 1`}
      preserveAspectRatio="none"
      style={{ height: DOT_Y }}
      aria-hidden="true"
    >
      <path
        d={`M ${x1} 0 C ${x1} 0.55, ${x2} 0.45, ${x2} 1`}
        fill="none"
        stroke={laneColor(from === "main" ? to : from)}
        strokeWidth={2}
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

function GraphCell({ row }: { row: HistoryRow }) {
  const { event, activeLanes, curveFrom } = row;
  return (
    <div className="ht-graph" aria-hidden="true">
      {activeLanes.map((lane) => {
        const isForkLane = event.kind === "fork" && lane === event.lane;
        const isMergedLane = event.kind === "merge" && lane === curveFrom;
        return (
          <span
            key={lane}
            className={[
              "ht-line",
              lane === "main" ? "ht-line-main" : "",
              event.kind === "gap" ? "ht-line-gap" : "",
              event.kind === "head" ? "ht-line-head" : ""
            ].join(" ")}
            style={{
              left: `calc(var(--lane-w) * ${laneIndex(lane)} + var(--lane-w) / 2)`,
              background: laneColor(lane),
              top: isForkLane ? DOT_Y : 0,
              bottom: isMergedLane ? `calc(100% - ${DOT_Y}px)` : 0
            }}
          />
        );
      })}
      {curveFrom && <Curve from={curveFrom} to={event.lane} />}
      {event.kind === "gap" ? (
        <span
          className="ht-gap-dots"
          style={{ left: `calc(var(--lane-w) / 2)`, top: DOT_Y }}
        >
          ⋯
        </span>
      ) : event.kind === "head" ? (
        activeLanes.map((lane) => (
          <span
            key={lane}
            className="ht-dot ht-dot-ongoing"
            style={{
              left: `calc(var(--lane-w) * ${laneIndex(lane)} + var(--lane-w) / 2)`,
              top: DOT_Y,
              background: laneColor(lane),
              color: laneColor(lane)
            }}
          />
        ))
      ) : (
        <span
          className={event.ongoing ? "ht-dot ht-dot-ongoing" : "ht-dot"}
          style={{
            left: `calc(var(--lane-w) * ${laneIndex(event.lane)} + var(--lane-w) / 2)`,
            top: DOT_Y,
            background: laneColor(event.lane),
            color: laneColor(event.lane)
          }}
        />
      )}
    </div>
  );
}

export default function Experience() {
  const rows = buildHistoryRows(HISTORY_EVENTS);
  return (
    <section id="experience" className="section container-shell" aria-labelledby="experience-title">
      <SectionHeading
        id="experience-title"
        index="02"
        eyebrow="THE JOURNEY"
        title="Real work. Real learning."
        description="One main line, a few branches — work, college, and community running in parallel since 2018."
      />
      <div className="history-tree" data-reveal>
        <p className="ht-command" aria-hidden="true">
          <span>$</span> git log --graph --oneline --all
        </p>
        <ul className="ht-legend" aria-label="Branch legend">
          {LANES.map((lane) => (
            <li key={lane.id}>
              <span
                className="ht-legend-swatch"
                style={{ background: lane.color }}
                aria-hidden="true"
              />
              {lane.label}
            </li>
          ))}
        </ul>
        <ol className="ht-rows" role="list">
          {rows.map((row) => {
            const { event } = row;
            const description = descriptionFor(row);
            return (
              <li className={`ht-row ht-row-${event.kind}`} key={event.id}>
                <div className="ht-year" aria-hidden="true">{event.year}</div>
                <GraphCell row={row} />
                <div className="ht-content">
                  <p className="ht-meta">
                    <span
                      className="ht-branch"
                      style={{
                        color: laneColor(event.lane),
                        borderColor: laneColor(event.lane)
                      }}
                    >
                      {event.branch}
                    </span>
                    <span className="ht-period">{event.period}</span>
                  </p>
                  <h3>{event.title}</h3>
                  {event.org && <p className="ht-org">{event.org}</p>}
                  {description && <p className="ht-desc">{description}</p>}
                </div>
              </li>
            );
          })}
        </ol>
      </div>
      <div className="experience-links">
        <a className="section-outbound" href="https://www.linkedin.com/in/rodrigo-pichara-a6202a27b/" target="_blank" rel="noopener noreferrer">
          See more on LinkedIn <span aria-hidden="true">↗</span>
        </a>
      </div>
    </section>
  );
}
