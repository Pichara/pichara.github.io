/**
 * Pure command parser for the interactive hero terminal.
 *
 * No DOM access, no side effects, no imports of modules with side effects
 * (notably it does NOT import `src/data.ts` — that module imports `.svg`
 * assets, which Node's type-stripping test runner cannot load). The caller
 * (Terminal.tsx, bundled by Vite) passes the portfolio data in; tests pass
 * a fixture with the same shape.
 */

import { QUANTUM_ROOT_KEY_INTRO } from "./quantum-root-key.ts";

export type TerminalLine =
  | { kind: "text"; text: string }
  | { kind: "link"; label: string; href: string; internal: boolean };

export type TerminalAction =
  | { type: "navigate"; to: string }
  | { type: "open"; href: string }
  | { type: "clear" }
  | { type: "start-game" };

export type CommandResult = {
  lines: TerminalLine[];
  action?: TerminalAction;
};

/** Structural shape of the portfolio data the parser reads. */
export type PortfolioData = {
  profile: {
    name: string;
    role: string;
    location: string;
    email: string;
    github: string;
    linkedin: string;
    summaryShort: string;
  };
  skills: {
    languages: string[];
    frameworks: string[];
    tools: string[];
    interests: string[];
  };
  timeline: {
    title: string;
    org: string;
    period: string;
  }[];
  projects: {
    name: string;
    description: string;
    stack: string[];
    link: string;
    internal?: boolean;
  }[];
};

export type CommandContext = {
  /** Commands run so far this session, oldest first (includes the current one). */
  history: string[];
  data: PortfolioData;
};

const CYBERTOOLKIT_URL = "https://github.com/Pichara/CyberToolKit";

const text = (text: string): TerminalLine => ({ kind: "text", text });
const link = (label: string, href: string, internal = false): TerminalLine => ({
  kind: "link",
  label,
  href,
  internal,
});

const result = (lines: TerminalLine[], action?: TerminalAction): CommandResult =>
  action === undefined ? { lines } : { lines, action };

/** Public commands shown by `help` and Tab completion. */
export const COMMANDS: { name: string; description: string }[] = [
  { name: "help", description: "list all commands" },
  { name: "whoami", description: "who is Rodrigo?" },
  { name: "about", description: "short bio" },
  { name: "skills", description: "languages, frameworks and tools" },
  { name: "projects", description: "list projects — `projects <n>` for details" },
  { name: "experience", description: "work, leadership and education" },
  { name: "contact", description: "email, GitHub and LinkedIn" },
  { name: "social", description: "print GitHub and LinkedIn links" },
  { name: "github", description: "open the GitHub profile" },
  { name: "linkedin", description: "open the LinkedIn profile" },
  { name: "studio", description: "open the Diagram Studio" },
  { name: "cybertoolkit", description: "about the pentesting toolkit" },
  { name: "open", description: "open a target — `open <studio|github|linkedin|project>`" },
  { name: "echo", description: "print text back" },
  { name: "date", description: "current date and time" },
  { name: "history", description: "commands run this session" },
  { name: "banner", description: "reprint the welcome lines" },
  { name: "neofetch", description: "system summary, portfolio style" },
  { name: "cat", description: "`cat focus.json` — the focus file" },
  { name: "clear", description: "clear the screen" },
  { name: "sudo", description: "try it and see" },
  { name: "theme", description: "the one and only theme" },
];

/** Command names, for Tab completion. */
export const COMMAND_NAMES: string[] = COMMANDS.map((c) => c.name);

export const BANNER_LINES: string[] = [
  "pichara.io — portfolio terminal",
  'type "help" to see what I can do.',
];

function banner(): TerminalLine[] {
  return BANNER_LINES.map((line) => text(line));
}

function helpLines(): TerminalLine[] {
  return [
    text("Available commands:"),
    ...COMMANDS.map((c) => text(`  ${c.name.padEnd(12)} ${c.description}`)),
  ];
}

function projectDetail(p: PortfolioData["projects"][number], index: number): TerminalLine[] {
  return [
    text(`[${index + 1}] ${p.name}`),
    text(`  ${p.description}`),
    text(`  stack: ${p.stack.join(", ")}`),
    link(`  ${p.link}`, p.link, p.internal === true),
  ];
}

function findProject(data: PortfolioData, arg: string): { project: PortfolioData["projects"][number]; index: number } | undefined {
  const n = Number(arg);
  if (Number.isInteger(n) && n >= 1 && n <= data.projects.length) {
    return { project: data.projects[n - 1], index: n - 1 };
  }
  const needle = arg.toLowerCase();
  const index = data.projects.findIndex((p) => p.name.toLowerCase().includes(needle));
  return index === -1 ? undefined : { project: data.projects[index], index };
}

/**
 * Parse one raw input line and return the output lines plus, optionally,
 * an action the component should perform.
 * Never throws for unknown input — unknown commands get a friendly hint.
 */
export function parseCommand(raw: string, context: CommandContext): CommandResult {
  const { data } = context;
  const trimmed = raw.trim();
  const parts = trimmed.split(/\s+/).filter((p) => p.length > 0);
  const name = (parts[0] ?? "").toLowerCase();
  const args = parts.slice(1);
  const argText = args.join(" ");

  switch (name) {
    case "":
      return result([]);

    case "help":
      return result(helpLines());

    case "whoami":
      return result([text(`${data.profile.name} — ${data.profile.role}`)]);

    case "about":
      return result([text(data.profile.summaryShort)]);

    case "skills":
      return result([
        text(`languages:  ${data.skills.languages.join(", ")}`),
        text(`frameworks: ${data.skills.frameworks.join(", ")}`),
        text(`tools:      ${data.skills.tools.join(", ")}`),
        text(`interests:  ${data.skills.interests.join(", ")}`),
      ]);

    case "projects": {
      if (args.length === 0) {
        return result([
          text("Projects:"),
          ...data.projects.map((p, i) =>
            text(`  [${i + 1}] ${p.name} — ${p.stack.join(", ")}`),
          ),
          text('tip: `projects <n>` for details, `open <n>` to visit one.'),
        ]);
      }
      const found = findProject(data, args[0]);
      if (found === undefined) {
        return result([
          text(`no project matches "${args[0]}" — ${data.projects.length} projects, try \`projects\` to list them.`),
        ]);
      }
      return result(projectDetail(found.project, found.index));
    }

    case "experience":
      return result([
        text("Experience:"),
        ...data.timeline.map((t) => text(`  ${t.title} — ${t.org} (${t.period})`)),
      ]);

    case "contact":
      return result([
        text("You can reach me at:"),
        link(`  email: ${data.profile.email}`, `mailto:${data.profile.email}`),
        link(`  github: ${data.profile.github}`, data.profile.github),
        link(`  linkedin: ${data.profile.linkedin}`, data.profile.linkedin),
      ]);

    case "social":
      return result([
        link(`github: ${data.profile.github}`, data.profile.github),
        link(`linkedin: ${data.profile.linkedin}`, data.profile.linkedin),
      ]);

    case "github":
      return result(
        [link(data.profile.github, data.profile.github)],
        { type: "open", href: data.profile.github },
      );

    case "linkedin":
      return result(
        [link(data.profile.linkedin, data.profile.linkedin)],
        { type: "open", href: data.profile.linkedin },
      );

    case "studio":
      return result(
        [
          text("Pichara Diagram Studio — browser-based diagram editor, Lucidchart-style."),
          text("No backend, no account. Opening it now…"),
        ],
        { type: "navigate", to: "/diagram" },
      );

    case "cybertoolkit":
      return result(
        [
          text("CyberToolKit — my pentesting toolkit: Nmap, Wireshark, Burp, ffuf, Nuclei,"),
          text("Nessus, Hashcat, John, Metasploit and Frida in one place. Defensive + offensive."),
        ],
        { type: "open", href: CYBERTOOLKIT_URL },
      );

    case "open": {
      if (args.length === 0) {
        return result([
          text("usage: open <studio | github | linkedin | project name or number>"),
          text("try `open studio`, `open github`, or `open 1`."),
        ]);
      }
      const target = argText.toLowerCase();
      if (target === "studio" || target === "diagram" || target === "diagram studio") {
        return result(
          [text("Opening the Diagram Studio…")],
          { type: "navigate", to: "/diagram" },
        );
      }
      if (target === "github") {
        return result(
          [link(data.profile.github, data.profile.github)],
          { type: "open", href: data.profile.github },
        );
      }
      if (target === "linkedin") {
        return result(
          [link(data.profile.linkedin, data.profile.linkedin)],
          { type: "open", href: data.profile.linkedin },
        );
      }
      const found = findProject(data, argText);
      if (found !== undefined) {
        const action: TerminalAction =
          found.project.internal === true
            ? { type: "navigate", to: found.project.link }
            : { type: "open", href: found.project.link };
        return result(
          [text(`Opening ${found.project.name}…`)],
          action,
        );
      }
      return result([
        text(`don't know how to open "${argText}".`),
        text("try `open studio`, `open github`, `open linkedin`, or `open <project number>`."),
      ]);
    }

    case "echo":
      return result([text(argText)]);

    case "date":
      return result([text(new Date().toString())]);

    case "history":
      return result(
        context.history.length === 0
          ? [text("no commands yet this session.")]
          : context.history.map((h, i) => text(`  ${i + 1}  ${h}`)),
      );

    case "banner":
      return result(banner());

    case "neofetch":
      return result([
        text(`${data.profile.name} @ pichara.io`),
        text("─────────────────────────────"),
        text(`role:     ${data.profile.role}`),
        text(`location: ${data.profile.location}`),
        text(`stack:    ${data.skills.languages.join(", ")}`),
        text(`shell:    pichara-shell 1.0`),
        text(`theme:    matrix (green on black)`),
      ]);

    case "cat": {
      if (argText.toLowerCase() === "focus.json") {
        return result([
          text("{"),
          text('  "role": "Software Developer",'),
          text('  "stack": ["C#", "Python", "React"],'),
          text('  "interests": ["Security", "AI", "Systems"]'),
          text("}"),
        ]);
      }
      return result([text(`cat: ${argText === "" ? "missing file" : argText}: no such file — try \`cat focus.json\``)]);
    }

    case "clear":
      return result([], { type: "clear" });

    case "sudo":
      return result([text("nice try — this terminal runs on good vibes, not root.")]);

    case "theme":
      return result([text("matrix — green on black. the only theme here.")]);

    case "game":
      return result(QUANTUM_ROOT_KEY_INTRO.map(text), { type: "start-game" });

    default:
      return result([
        text(`command not found: ${name} — type "help" to see what I understand.`),
      ]);
  }
}
