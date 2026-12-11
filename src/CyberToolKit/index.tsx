import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

import MatrixRain from "../components/MatrixRain";
import cover from "../assets/project-cybertoolkit.svg";
import { CYBERTOOLKIT_REPO_URL, CYBERTOOLKIT_RUNTIME_PREREQUISITES, CYBERTOOLKIT_SCREENSHOTS, CYBERTOOLKIT_TOOL_REQUIREMENTS, CYBERTOOLKIT_TOOLS } from "./data";
import "./cybertoolkit.css";

export default function CyberToolKitPage() {
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = "CyberToolKit | Pichara.io";
    return () => { document.title = previousTitle; };
  }, []);

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    const main = mainRef.current;
    if (main && !main.contains(document.activeElement)) main.focus({ preventScroll: true });
  }, []);

  return (
    <div className="ctk-root relative isolate min-h-dvh bg-[#030a07] text-emerald-50">
      <div className="ctk-rain" aria-hidden="true"><MatrixRain enabled /></div>
      <main ref={mainRef} tabIndex={-1} className="ctk-main relative mx-auto w-full max-w-[76rem] px-4 pb-12 pt-5 sm:px-8 sm:pt-7 lg:px-10">
        <nav aria-label="CyberToolKit navigation" className="flex items-center justify-between gap-3 border-b border-emerald-300/15 pb-4">
          <Link to="/#projects" className="ctk-back"><span aria-hidden="true">←</span> Back to Projects</Link>
          <Link to="/" className="ctk-wordmark">Pichara.io</Link>
        </nav>

        <header className="ctk-hero relative my-6 grid overflow-hidden rounded-[1.25rem] border border-emerald-300/25 md:my-8 md:grid-cols-[.9fr_1.1fr]">
          <div className="relative z-[1] self-center px-6 py-8 sm:px-10 sm:py-10 lg:px-12">
            <p><span className="ctk-badge">In development</span></p>
            <h1 className="mt-5 font-display text-[clamp(3rem,8vw,5.5rem)] font-bold leading-[.95] tracking-[-.05em] text-emerald-50">CyberToolKit</h1>
            <p className="mt-5 max-w-[42ch] text-base leading-relaxed text-emerald-100/75 sm:text-lg">
              Defensive and offensive pentesting in one desktop workspace — 10 integrated security tools behind a single Matrix-themed interface.
            </p>
            <p className="mt-6">
              <a href={CYBERTOOLKIT_REPO_URL} target="_blank" rel="noreferrer" className="ctk-button">
                View on GitHub <span aria-hidden="true">↗</span>
              </a>
            </p>
          </div>
          <img src={cover} alt="" fetchPriority="high" className="h-36 w-full object-cover object-[50%_50%] sm:h-48 md:h-full md:max-h-[19rem]" />
        </header>

        <section className="ctk-section" aria-labelledby="ctk-tools-heading">
          <h2 id="ctk-tools-heading">Integrated tools</h2>
          <p>
            Ten tools, one launcher — scans, captures, cracking and instrumentation without juggling
            separate installs. Detailed write-ups for each tool land with the next update.
          </p>
          <ul className="ctk-tool-grid">
            {CYBERTOOLKIT_TOOLS.map((tool) => (
              <li key={tool.name} className="ctk-tool-card">
                <h3>{tool.name}</h3>
                <p>{tool.description}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="ctk-section" aria-labelledby="ctk-requirements-heading">
          <h2 id="ctk-requirements-heading">Requirements</h2>
          <p>
            CyberToolKit ships the app only — none of the ten tools are bundled, so
            install the tools you plan to use on your machine and the app detects
            each installation.
          </p>
          <h3 className="ctk-subheading">Run it from source</h3>
          <ul className="ctk-req-list">
            {CYBERTOOLKIT_RUNTIME_PREREQUISITES.map((req) => (
              <li key={req.name} className="ctk-req-item">
                <strong>{req.name}</strong>
                <span>{req.detail}</span>
              </li>
            ))}
          </ul>
          <h3 className="ctk-subheading">The ten tools, on your machine</h3>
          <ul className="ctk-req-list">
            {CYBERTOOLKIT_TOOL_REQUIREMENTS.map((req) => (
              <li key={req.tool} className="ctk-req-item">
                <strong>{req.tool}</strong>
                <span className="ctk-kind">{requirementKindLabel(req.kind)}</span>
                <span>{req.note}</span>
              </li>
            ))}
          </ul>
          <p className="ctk-note">
            The CyberToolKit README documents the runtime prerequisites above; it
            does not list per-tool install steps — install each tool from its own
            vendor or Kali packages and let CyberToolKit detect it.
          </p>
        </section>

        <section className="ctk-section" aria-labelledby="ctk-download-heading">
          <h2 id="ctk-download-heading">Download</h2>
          <p>
            No packaged download exists yet — packaged downloads are coming soon.
            Until then, build and run CyberToolKit from source, straight from the
            repository.
          </p>
          <p>
            <a href={CYBERTOOLKIT_REPO_URL} target="_blank" rel="noreferrer" className="ctk-button">
              Get the source on GitHub <span aria-hidden="true">↗</span>
            </a>
          </p>
          <h3 className="ctk-subheading">Build from source</h3>
          <p>From the repository root, with the prerequisites above installed:</p>
          <pre className="ctk-code"><code>{`git clone ${CYBERTOOLKIT_REPO_URL}.git
cd CyberToolKit
python3.12 -m venv venv
venv/bin/python -m pip install -r services/python/requirements.txt
dotnet restore
dotnet build --configuration Release --no-restore
dotnet run --project src/CyberToolKit.API`}</code></pre>
          <p>
            With the API running, check its health at{" "}
            <code className="ctk-inline-code">http://localhost:5150/health</code>.
          </p>
          <p className="ctk-note">
            These steps run the API from source, as documented in the README. The
            README does not document a desktop-app build, and no packaged installer
            exists yet.
          </p>
        </section>

        <section className="ctk-section" aria-labelledby="ctk-screenshots-heading">
          <h2 id="ctk-screenshots-heading">Screenshots</h2>
          <p>
            The 38 screenshots below exist as captures and will appear here once
            their image files are uploaded to the repository — image files cannot
            ride the text-only snapshot push, so they need a direct push to main by
            the owner or Codex.
          </p>
          <h3 className="ctk-subheading">App views</h3>
          <ul className="ctk-shot-grid">
            {CYBERTOOLKIT_SCREENSHOTS.filter((shot) => shot.group === "app").map((shot) => (
              <ScreenshotTile key={shot.capture} capture={shot.capture} label={shot.label} />
            ))}
          </ul>
          <h3 className="ctk-subheading">Per-tool views</h3>
          <ul className="ctk-shot-grid">
            {CYBERTOOLKIT_SCREENSHOTS.filter((shot) => shot.group === "tool").map((shot) => (
              <ScreenshotTile key={shot.capture} capture={shot.capture} label={shot.label} />
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}

function requirementKindLabel(kind: "binary" | "running-app" | "library"): string {
  if (kind === "running-app") return "Running app";
  if (kind === "library") return "Library";
  return "Binary";
}

function ScreenshotTile({ capture, label }: { capture: string; label: string }) {
  const [missing, setMissing] = useState(false);
  return (
    <li className="ctk-shot">
      {missing ? (
        <span className="ctk-shot-frame" aria-hidden="true">Screenshot coming soon</span>
      ) : (
        <img
          src={`${import.meta.env.BASE_URL}screenshots/cybertoolkit/${capture}.png`}
          alt={label}
          loading="lazy"
          className="ctk-shot-img"
          onError={() => setMissing(true)}
        />
      )}
      <span className="ctk-shot-label">{label}</span>
      <code className="ctk-shot-capture">{capture}</code>
    </li>
  );
}
