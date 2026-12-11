import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { CYBERTOOLKIT_REPO_URL, CYBERTOOLKIT_TOOLS } from "../src/CyberToolKit/data.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dataTs = readFileSync(join(root, "src", "data.ts"), "utf8");
const mainTsx = readFileSync(join(root, "src", "main.tsx"), "utf8");

// src/data.ts imports SVGs, which Node cannot resolve, so the projects entry
// is asserted on the source (same convention as the format-popup tests).

test("projects entry links CyberToolKit to the internal /cybertoolkit route", () => {
  const entry = dataTs.slice(dataTs.indexOf('name: "CyberToolKit"'));
  assert.ok(entry.length > 0, "no CyberToolKit entry in projects");
  assert.match(entry, /link: "\/cybertoolkit"/);
  assert.match(entry, /internal: true/);
  assert.match(entry, /image: cybertoolkit/);
  assert.match(entry, /Electron/);
  assert.match(dataTs, /import cybertoolkit from "\.\/assets\/project-cybertoolkit\.svg";/);
  assert.ok(existsSync(join(root, "src", "assets", "project-cybertoolkit.svg")));
});

test("the /cybertoolkit route is lazy-loaded in main.tsx", () => {
  assert.match(mainTsx, /lazy\(\(\) => import\("\.\/CyberToolKit"\)\)/);
  assert.match(mainTsx, /path="\/cybertoolkit"/);
});

test("the tool list has exactly the 10 integrated tools, each named once", () => {
  const names = CYBERTOOLKIT_TOOLS.map((tool) => tool.name);
  assert.equal(names.length, 10);
  assert.equal(new Set(names).size, 10);
  assert.deepEqual(names, [
    "Nmap",
    "Wireshark",
    "Burp Suite",
    "ffuf",
    "Nuclei",
    "Nessus",
    "Hashcat",
    "John the Ripper",
    "Metasploit",
    "Frida"
  ]);
  for (const tool of CYBERTOOLKIT_TOOLS) {
    assert.equal(typeof tool.description, "string");
    assert.ok(tool.description.trim().length > 0, `${tool.name} needs a description`);
  }
});

test("the repo link points at the CyberToolKit repository", () => {
  assert.equal(CYBERTOOLKIT_REPO_URL, "https://github.com/Pichara/CyberToolKit");
});

import {
  CYBERTOOLKIT_RUNTIME_PREREQUISITES,
  CYBERTOOLKIT_SCREENSHOTS,
  CYBERTOOLKIT_TOOL_REQUIREMENTS
} from "../src/CyberToolKit/data.ts";

const pageTsx = readFileSync(join(root, "src", "CyberToolKit", "index.tsx"), "utf8");

function requirementFor(tool) {
  const found = CYBERTOOLKIT_TOOL_REQUIREMENTS.filter((req) => req.tool === tool);
  assert.equal(found.length, 1, `${tool} must appear exactly once in the requirements`);
  return found[0];
}

test("requirements cover all 10 tools: ffuf/Nuclei/Hashcat/John are binaries, Burp/Nessus are running apps", () => {
  const tools = CYBERTOOLKIT_TOOL_REQUIREMENTS.map((req) => req.tool);
  assert.equal(tools.length, 10);
  assert.deepEqual([...tools].sort(), [...CYBERTOOLKIT_TOOLS.map((tool) => tool.name)].sort());
  for (const tool of ["ffuf", "Nuclei", "Hashcat", "John the Ripper"]) {
    assert.equal(requirementFor(tool).kind, "binary", `${tool} must be a binary requirement`);
  }
  for (const tool of ["Burp Suite", "Nessus"]) {
    assert.equal(requirementFor(tool).kind, "running-app", `${tool} must be a running-app requirement`);
  }
  for (const req of CYBERTOOLKIT_TOOL_REQUIREMENTS) {
    assert.ok(["binary", "running-app", "library"].includes(req.kind), `${req.tool} has an unknown kind`);
    assert.ok(req.note.trim().length > 0, `${req.tool} needs a requirement note`);
  }
});

test("runtime prerequisites are the .NET 10 SDK and Python 3.12 from the README", () => {
  const names = CYBERTOOLKIT_RUNTIME_PREREQUISITES.map((req) => req.name);
  assert.ok(names.includes(".NET 10 SDK"), "missing .NET 10 SDK prerequisite");
  assert.ok(names.includes("Python 3.12"), "missing Python 3.12 prerequisite");
  const dotnet = CYBERTOOLKIT_RUNTIME_PREREQUISITES.find((req) => req.name === ".NET 10 SDK");
  assert.match(dotnet.detail, /10\.0\.100/);
});

test("the Metasploit description is auxiliary-only and claims no exploit execution", () => {
  const metasploit = CYBERTOOLKIT_TOOLS.find((tool) => tool.name === "Metasploit");
  assert.match(metasploit.description, /auxiliary/i);
  assert.match(metasploit.description, /not supported/i);
  assert.doesNotMatch(metasploit.description, /exploit development/i);
});

test("the page has no packaged-download link", () => {
  assert.doesNotMatch(pageTsx, /AppImage/i, "no packaged AppImage download exists yet");
  assert.doesNotMatch(pageTsx, /\.deb/i, "no packaged .deb download exists yet");
});

test("the gallery renders each screenshot as an image with a placeholder fallback", () => {
  const screenshotsSection = pageTsx.slice(pageTsx.indexOf('id="ctk-screenshots-heading"'));
  assert.ok(screenshotsSection.length > 0, "screenshots section missing");
  assert.match(screenshotsSection, /<img/, "the gallery must render an <img> per screenshot");
  assert.match(
    pageTsx,
    /import\.meta\.env\.BASE_URL\}screenshots\/cybertoolkit\/\$\{capture\}\.png/,
    "image paths must come from the capture name under screenshots/cybertoolkit, honouring the site base"
  );
  assert.match(pageTsx, /loading="lazy"/, "gallery images must load lazily");
  assert.match(pageTsx, /onError=\{\(\) => setMissing\(true\)\}/, "a missing image must fall back to the placeholder");
  assert.match(pageTsx, /Screenshot coming soon/, "the placeholder frame must stay for screenshots not uploaded yet");
});

test("the screenshot gallery names all 38 real captures, with no file extension", () => {
  assert.equal(CYBERTOOLKIT_SCREENSHOTS.length, 38);
  const captures = CYBERTOOLKIT_SCREENSHOTS.map((shot) => shot.capture);
  assert.equal(new Set(captures).size, 38, "capture names must be unique");
  assert.equal(CYBERTOOLKIT_SCREENSHOTS.filter((shot) => shot.group === "app").length, 4);
  assert.equal(CYBERTOOLKIT_SCREENSHOTS.filter((shot) => shot.group === "tool").length, 34);
  for (const shot of CYBERTOOLKIT_SCREENSHOTS) {
    assert.doesNotMatch(shot.capture, /\.(png|jpg)$/i, `${shot.capture} must not carry a file extension`);
    assert.ok(shot.label.trim().length > 0, `${shot.capture} needs a label`);
  }
  assert.match(pageTsx, /CYBERTOOLKIT_SCREENSHOTS/, "the gallery must render from the screenshots data");
  for (const capture of ["01-dashboard", "02-search-nmap", "03-all-tools", "04-settings"]) {
    assert.ok(captures.includes(capture), `missing app-view capture ${capture}`);
  }
});
