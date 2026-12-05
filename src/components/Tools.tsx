import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { tools } from "../data";
import { IconArrowUpRight } from "./Icons";
import SectionHeading from "./SectionHeading";

type ToolLinkProps = {
  internal?: boolean;
  to: string;
  className: string;
  ariaLabel: string;
  children: ReactNode;
};

/**
 * Internal tools (e.g. the Diagram Studio) navigate inside the app in the
 * same tab; every other tool links out in a new tab.
 */
function ToolLink({ internal, to, className, ariaLabel, children }: ToolLinkProps) {
  if (internal) {
    return (
      <Link className={className} to={to} aria-label={ariaLabel}>
        {children}
      </Link>
    );
  }
  return (
    <a className={className} href={to} target="_blank" rel="noopener noreferrer" aria-label={ariaLabel}>
      {children}
    </a>
  );
}

export default function Tools() {
  return (
    <section id="tools" className="section container-shell" aria-labelledby="tools-title">
      <SectionHeading
        id="tools-title"
        index="04"
        eyebrow="TOOLS & APPS"
        title="Tools you can play with."
        description="Live apps that run entirely in your browser — no backend, no account, no install. Open one and start using it."
      />
      <div className="projects-grid">
        {tools.map((tool) => (
          <article className="project-card tool-card" key={tool.name} data-reveal>
            <div className="project-content">
              <div className="project-title-row">
                <h3>{tool.name}</h3>
                {tool.status && (
                  <span className="tool-status">
                    <span className="status-dot" aria-hidden="true" />
                    {tool.status}
                  </span>
                )}
              </div>
              <p>{tool.description}</p>
              <div className="project-stack">
                {tool.stack.map((technology) => <span key={technology}>{technology}</span>)}
              </div>
              <ToolLink
                internal={tool.internal}
                to={tool.link}
                className="button button-small button-primary tool-cta"
                ariaLabel={tool.internal ? "Open Diagram Studio" : `Open ${tool.name}`}
              >
                Open Studio <IconArrowUpRight className="button-icon" />
              </ToolLink>
            </div>
          </article>
        ))}
      </div>
      <div className="more-work" data-reveal>
        <p>More tools coming soon.</p>
      </div>
    </section>
  );
}
