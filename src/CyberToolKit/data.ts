export type CyberTool = {
  name: string;
  description: string;
};

/**
 * The 10 security tools integrated into CyberToolKit. The list is the single
 * source of truth for the page and its tests; per-tool write-ups land in a
 * later slice.
 */
export const CYBERTOOLKIT_TOOLS: readonly CyberTool[] = [
  { name: "Nmap", description: "Network discovery and port scanning." },
  { name: "Wireshark", description: "Live packet capture and protocol analysis." },
  { name: "Burp Suite", description: "Web proxy for intercepting and testing HTTP traffic." },
  { name: "ffuf", description: "Fast web fuzzer for directories, files and parameters." },
  { name: "Nuclei", description: "Template-based vulnerability scanning." },
  { name: "Nessus", description: "Vulnerability assessment and compliance scanning." },
  { name: "Hashcat", description: "GPU-accelerated password hash cracking." },
  { name: "John the Ripper", description: "CPU password hash auditing and cracking." },
  { name: "Metasploit", description: "Auxiliary-module scanning and validation (exploit execution is not supported)." },
  { name: "Frida", description: "Dynamic instrumentation toolkit for running apps." }
];

/**
 * The CyberToolKit repository is private for now, so the page does not link
 * to it yet. Kept here so the GitHub buttons and clone instructions can be
 * restored in one step once the repository goes public.
 */
export const CYBERTOOLKIT_REPO_URL = "https://github.com/Pichara/CyberToolKit";

/**
 * Runtime prerequisites for running CyberToolKit from source, exactly as
 * stated in the CyberToolKit README: the .NET 10 SDK (version per
 * global.json) and Python 3.12 for the domain services. The README does not
 * document a Node/Electron build, so no desktop-build prerequisite is
 * listed here.
 */
export type CyberToolKitRuntimePrerequisite = {
  name: string;
  detail: string;
};

export const CYBERTOOLKIT_RUNTIME_PREREQUISITES: readonly CyberToolKitRuntimePrerequisite[] = [
  {
    name: ".NET 10 SDK",
    detail: "Version 10.0.100 per global.json — builds and runs the API."
  },
  {
    name: "Python 3.12",
    detail: "For the Python domain services — create a repo-root venv and install services/python/requirements.txt."
  }
];

/**
 * What has to be installed on the host machine for each of the 10 tools.
 * CyberToolKit ships the app only — none of the ten tools are bundled
 * (docs/PACKAGING.md) — so each tool is installed by the user and detected
 * by the app (binary path + version, or a running app with API access).
 * The CyberToolKit README itself does not list per-tool install steps.
 */
export type CyberToolKitToolRequirement = {
  tool: string;
  /** How the tool is provided on the host: a binary, a running app, or a library. */
  kind: "binary" | "running-app" | "library";
  note: string;
};

export const CYBERTOOLKIT_TOOL_REQUIREMENTS: readonly CyberToolKitToolRequirement[] = [
  { tool: "Nmap", kind: "binary", note: "nmap executable — the app detects the installed binary and its version." },
  { tool: "Wireshark", kind: "running-app", note: "Desktop app for live capture; the app launches its GUI." },
  { tool: "Burp Suite", kind: "running-app", note: "Running instance with its API enabled and a key stored for API access." },
  { tool: "ffuf", kind: "binary", note: "ffuf binary on the machine." },
  { tool: "Nuclei", kind: "binary", note: "nuclei binary on the machine." },
  { tool: "Nessus", kind: "running-app", note: "Local Nessus server running, with API access enabled and keys stored." },
  { tool: "Hashcat", kind: "binary", note: "hashcat binary on the machine." },
  { tool: "John the Ripper", kind: "binary", note: "john binary on the machine." },
  { tool: "Metasploit", kind: "binary", note: "Metasploit Framework (msfconsole) — auxiliary modules only; exploit execution is refused." },
  { tool: "Frida", kind: "library", note: "Python bindings (frida-core), used directly by the domain services." }
];

/**
 * Screenshots of the app, as labelled placeholders. `capture` is the real
 * capture name without a file extension — the image files themselves are
 * NOT in this repo yet, so the gallery renders placeholders until they are
 * uploaded. There are 38 captures: 4 app views and 34 per-tool views.
 */
export type CyberToolKitScreenshot = {
  /** Real capture name, extension omitted (e.g. "01-dashboard"). */
  capture: string;
  label: string;
  group: "app" | "tool";
};

export const CYBERTOOLKIT_SCREENSHOTS: readonly CyberToolKitScreenshot[] = [
  { capture: "01-dashboard", label: "Dashboard", group: "app" },
  { capture: "02-search-nmap", label: "Search — Nmap", group: "app" },
  { capture: "03-all-tools", label: "All tools", group: "app" },
  { capture: "04-settings", label: "Settings", group: "app" },
  { capture: "nmap-config", label: "Nmap — Configuration", group: "tool" },
  { capture: "nmap-details", label: "Nmap — Details", group: "tool" },
  { capture: "nmap-execution", label: "Nmap — Execution", group: "tool" },
  { capture: "nmap-config-validation-error", label: "Nmap — Config validation error", group: "tool" },
  { capture: "nmap-execution-version-check-result", label: "Nmap — Execution, version check result", group: "tool" },
  { capture: "wireshark-config", label: "Wireshark — Configuration", group: "tool" },
  { capture: "wireshark-details", label: "Wireshark — Details", group: "tool" },
  { capture: "wireshark-execution", label: "Wireshark — Execution", group: "tool" },
  { capture: "burp-suite-config", label: "Burp Suite — Configuration", group: "tool" },
  { capture: "burp-suite-details", label: "Burp Suite — Details", group: "tool" },
  { capture: "burp-suite-execution", label: "Burp Suite — Execution", group: "tool" },
  { capture: "burp-suite-config-api", label: "Burp Suite — Configuration, API", group: "tool" },
  { capture: "ffuf-config", label: "ffuf — Configuration", group: "tool" },
  { capture: "ffuf-details", label: "ffuf — Details", group: "tool" },
  { capture: "ffuf-execution", label: "ffuf — Execution", group: "tool" },
  { capture: "nuclei-config", label: "Nuclei — Configuration", group: "tool" },
  { capture: "nuclei-details", label: "Nuclei — Details", group: "tool" },
  { capture: "nuclei-execution", label: "Nuclei — Execution", group: "tool" },
  { capture: "nessus-config", label: "Nessus — Configuration", group: "tool" },
  { capture: "nessus-details", label: "Nessus — Details", group: "tool" },
  { capture: "nessus-execution", label: "Nessus — Execution", group: "tool" },
  { capture: "nessus-config-api", label: "Nessus — Configuration, API", group: "tool" },
  { capture: "hashcat-config", label: "Hashcat — Configuration", group: "tool" },
  { capture: "hashcat-details", label: "Hashcat — Details", group: "tool" },
  { capture: "hashcat-execution", label: "Hashcat — Execution", group: "tool" },
  { capture: "john-the-ripper-config", label: "John the Ripper — Configuration", group: "tool" },
  { capture: "john-the-ripper-details", label: "John the Ripper — Details", group: "tool" },
  { capture: "john-the-ripper-execution", label: "John the Ripper — Execution", group: "tool" },
  { capture: "metasploit-config", label: "Metasploit — Configuration", group: "tool" },
  { capture: "metasploit-details", label: "Metasploit — Details", group: "tool" },
  { capture: "metasploit-execution", label: "Metasploit — Execution", group: "tool" },
  { capture: "frida-config", label: "Frida — Configuration", group: "tool" },
  { capture: "frida-details", label: "Frida — Details", group: "tool" },
  { capture: "frida-execution", label: "Frida — Execution", group: "tool" }
];
