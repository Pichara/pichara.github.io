import test from "node:test";
import assert from "node:assert/strict";
import {
  COMMAND_NAMES,
  parseCommand,
} from "../src/components/terminal/commands.ts";

/**
 * Fixture with the same shape (and the same headline values) as src/data.ts.
 * The parser takes data as a parameter instead of importing data.ts, because
 * data.ts imports `.svg` assets that Node's test runner cannot load.
 */
const DATA = {
  profile: {
    name: "Rodrigo Pichara Gomes",
    role: "Software Engineer | Backend, Python, AI, Cybersecurity",
    location: "Waterloo, Ontario, Canada",
    email: "rodrigopichara7@gmail.com",
    github: "https://github.com/Pichara",
    linkedin: "https://www.linkedin.com/in/rodrigo-pichara-a6202a27b/",
    summaryShort: "I'm a Software Engineering Technology student at Conestoga College.",
  },
  skills: {
    languages: ["Python", "C", "C#", "SQL", "HTML/CSS"],
    frameworks: [".NET Core", "Django", "PyTorch"],
    tools: ["Docker", "Git", "Linux"],
    interests: ["Backend development", "Cybersecurity"],
  },
  timeline: [
    { title: "IS Programmer · Full-Stack Developer (Co-op)", org: "Delta Elevator Co Ltd", period: "May 2026 – Present" },
    { title: "Executive Team Lead", org: "Google Developer Group", period: "Oct 2025 – Present" },
  ],
  projects: [
    { name: "Pichara Diagram Studio", description: "Browser-based diagram editor.", stack: ["React", "TypeScript"], link: "/diagram", internal: true },
    { name: "Sistema VidaViva", description: "Patient registration platform.", stack: ["Python", "Kivy"], link: "https://github.com/Pichara/Sistema-VidaViva" },
  ],
};

const ctx = (history = []) => ({ history, data: DATA });

const textOf = (result) =>
  result.lines.map((line) => (line.kind === "text" ? line.text : line.label));

test("help lists every command name", () => {
  const lines = textOf(parseCommand("help", ctx()));
  for (const name of COMMAND_NAMES) {
    assert.ok(lines.some((line) => line.includes(name)), `help should mention ${name}`);
  }
});

test("whoami returns the profile name and role", () => {
  const lines = textOf(parseCommand("whoami", ctx()));
  assert.equal(lines.length, 1);
  assert.ok(lines[0].includes("Rodrigo Pichara Gomes"));
  assert.ok(lines[0].includes("Software Engineer"));
});

test("about returns the short bio", () => {
  const lines = textOf(parseCommand("about", ctx()));
  assert.deepEqual(lines, [DATA.profile.summaryShort]);
});

test("skills returns the language, framework, tool and interest groups", () => {
  const joined = textOf(parseCommand("skills", ctx())).join("\n");
  assert.ok(joined.includes("Python"));
  assert.ok(joined.includes("Django"));
  assert.ok(joined.includes("Docker"));
  assert.ok(joined.includes("Cybersecurity"));
});

test("projects lists every project with its stack", () => {
  const lines = textOf(parseCommand("projects", ctx()));
  assert.ok(lines.some((line) => line.includes("Pichara Diagram Studio")));
  assert.ok(lines.some((line) => line.includes("Sistema VidaViva")));
  assert.ok(lines.some((line) => line.includes("React")));
});

test("projects 1 shows the first project's details", () => {
  const result = parseCommand("projects 1", ctx());
  const lines = textOf(result);
  assert.ok(lines.some((line) => line.includes("Pichara Diagram Studio")));
  assert.ok(lines.some((line) => line.includes("Browser-based diagram editor.")));
  assert.ok(result.lines.some((line) => line.kind === "link" && line.href === "/diagram"));
});

test("projects 99 (out of range) explains the range", () => {
  const lines = textOf(parseCommand("projects 99", ctx()));
  assert.equal(lines.length, 1);
  assert.match(lines[0], /no project matches/);
});

test("experience lists timeline entries with org and period", () => {
  const lines = textOf(parseCommand("experience", ctx()));
  assert.ok(lines.some((line) => line.includes("Delta Elevator") && line.includes("May 2026")));
  assert.ok(lines.some((line) => line.includes("Google Developer Group")));
});

test("contact returns clickable email, GitHub and LinkedIn links", () => {
  const result = parseCommand("contact", ctx());
  const links = result.lines.filter((line) => line.kind === "link");
  assert.equal(links.length, 3);
  assert.ok(links.some((line) => line.kind === "link" && line.href === "mailto:rodrigopichara7@gmail.com"));
  assert.ok(links.some((line) => line.kind === "link" && line.href === "https://github.com/Pichara"));
  assert.ok(links.some((line) => line.kind === "link" && line.href === DATA.profile.linkedin));
});

test("open studio returns the navigate action to /diagram", () => {
  const result = parseCommand("open studio", ctx());
  assert.deepEqual(result.action, { type: "navigate", to: "/diagram" });
});

test("studio returns the navigate action to /diagram", () => {
  const result = parseCommand("studio", ctx());
  assert.deepEqual(result.action, { type: "navigate", to: "/diagram" });
});

test("the removed toolkit command is no longer handled", () => {
  const result = parseCommand("cybertoolkit", ctx());
  assert.equal(result.action, undefined);
  assert.match(textOf(result)[0], /command not found/);
});

test("github returns the open action for the GitHub profile", () => {
  const result = parseCommand("github", ctx());
  assert.deepEqual(result.action, { type: "open", href: "https://github.com/Pichara" });
});

test("open with a project number opens that project", () => {
  const result = parseCommand("open 2", ctx());
  assert.deepEqual(result.action, { type: "open", href: "https://github.com/Pichara/Sistema-VidaViva" });
});

test("open with no argument prints usage", () => {
  const lines = textOf(parseCommand("open", ctx()));
  assert.match(lines[0], /usage: open/);
  assert.equal(parseCommand("open", ctx()).action, undefined);
});

test("open with an unknown target prints suggestions", () => {
  const lines = textOf(parseCommand("open nowhere", ctx()));
  assert.match(lines.join(" "), /don't know how to open/);
});

test("sudo returns the joke, no root", () => {
  const lines = textOf(parseCommand("sudo", ctx()));
  assert.match(lines[0], /good vibes, not root/);
  assert.equal(parseCommand("sudo rm -rf /", ctx()).action, undefined);
});

test("echo prints the text back", () => {
  assert.deepEqual(textOf(parseCommand("echo hello world", ctx())), ["hello world"]);
  assert.deepEqual(textOf(parseCommand("echo", ctx())), [""]);
});

test("clear returns the clear action with no lines", () => {
  const result = parseCommand("clear", ctx());
  assert.deepEqual(result.action, { type: "clear" });
  assert.deepEqual(result.lines, []);
});

test("history lists the session commands in order", () => {
  const result = parseCommand("history", ctx(["whoami", "skills", "history"]));
  const lines = textOf(result);
  assert.deepEqual(lines, ["  1  whoami", "  2  skills", "  3  history"]);
});

test("banner reprints the welcome lines", () => {
  const lines = textOf(parseCommand("banner", ctx()));
  assert.ok(lines.length >= 1);
  assert.match(lines.join(" "), /help/);
});

test("theme says matrix is the only theme", () => {
  assert.match(textOf(parseCommand("theme", ctx()))[0], /matrix/);
});

test("game starts Quantum Root Key as a hidden command", () => {
  const result = parseCommand("  GAME  ", ctx());
  assert.deepEqual(result.action, { type: "start-game" });
  assert.match(textOf(result).join(" "), /Quantum Root Key.*7 tries.*quit/);
  assert.ok(!COMMAND_NAMES.includes("game"));
});

test("unknown command returns the friendly hint, never a bare error", () => {
  const lines = textOf(parseCommand("frobnicate", ctx()));
  assert.equal(lines.length, 1);
  assert.match(lines[0], /command not found: frobnicate/);
  assert.match(lines[0], /type "help"/);
});

test("commands are case-insensitive", () => {
  assert.deepEqual(textOf(parseCommand("HELP", ctx())), textOf(parseCommand("help", ctx())));
  assert.ok(textOf(parseCommand("WhoAmI", ctx()))[0].includes("Rodrigo Pichara Gomes"));
  assert.deepEqual(parseCommand("CLEAR", ctx()).action, { type: "clear" });
});

test("leading/trailing and extra inner whitespace is ignored", () => {
  assert.deepEqual(textOf(parseCommand("   whoami   ", ctx())), textOf(parseCommand("whoami", ctx())));
  assert.deepEqual(textOf(parseCommand("echo   spaced   out", ctx())), ["spaced out"]);
  assert.deepEqual(parseCommand("  open   studio  ", ctx()).action, { type: "navigate", to: "/diagram" });
});

test("empty input produces no output", () => {
  assert.deepEqual(parseCommand("   ", ctx()), { lines: [] });
});

test("every command name has a parser case (no silent fall-through to not-found)", () => {
  for (const name of COMMAND_NAMES) {
    const arg = name === "open" ? "studio" : name === "cat" ? "focus.json" : name === "echo" ? "x" : "";
    const result = parseCommand(arg === "" ? name : `${name} ${arg}`, ctx(["x"]));
    assert.ok(
      !textOf(result).some((line) => line.startsWith("command not found")),
      `${name} should be handled`,
    );
  }
});
