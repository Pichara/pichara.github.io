import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { profile, projects, skills, timeline } from "../../data";
import {
  BANNER_LINES,
  COMMAND_NAMES,
  parseCommand,
  type CommandResult,
  type PortfolioData,
  type TerminalLine,
} from "./commands";
import { createQuantumRootKey, playQuantumRootKey, type QuantumRootKeyState } from "./quantum-root-key";

/** Max transcript entries kept in state, to bound memory on long sessions. */
const MAX_ENTRIES = 200;

const DATA: PortfolioData = { profile, skills, timeline, projects };

type Entry =
  | { id: number; type: "command"; command: string }
  | { id: number; type: "output"; lines: TerminalLine[] }
  | { id: number; type: "code" };

let nextId = 0;
const entryId = (): number => {
  nextId += 1;
  return nextId;
};

/** The boot transcript: the same `whoami` + `cat focus.json` the static hero showed. */
function bootEntries(): Entry[] {
  return [
    { id: entryId(), type: "command", command: "whoami" },
    { id: entryId(), type: "output", lines: [{ kind: "text", text: profile.name }] },
    { id: entryId(), type: "command", command: "cat focus.json" },
    { id: entryId(), type: "code" },
    {
      id: entryId(),
      type: "output",
      lines: BANNER_LINES.map((line) => ({ kind: "text", text: line })),
    },
  ];
}

function FocusJsonBlock() {
  return (
    <div className="terminal-code" aria-hidden="true">
      <div><span className="syntax-bracket">{"{"}</span></div>
      <div>&nbsp;&nbsp;<span className="syntax-key">"role"</span>: <span className="syntax-value">"Software Developer"</span>,</div>
      <div>&nbsp;&nbsp;<span className="syntax-key">"stack"</span>: [<span className="syntax-value">"C#"</span>, <span className="syntax-value">"Python"</span>, <span className="syntax-value">"React"</span>],</div>
      <div>&nbsp;&nbsp;<span className="syntax-key">"interests"</span>: [</div>
      <div>&nbsp;&nbsp;&nbsp;&nbsp;<span className="syntax-value">"Security"</span>, <span className="syntax-value">"AI"</span>, <span className="syntax-value">"Systems"</span></div>
      <div>&nbsp;&nbsp;]</div>
      <div><span className="syntax-bracket">{"}"}</span></div>
    </div>
  );
}

function OutputLine({ line }: { line: TerminalLine }) {
  if (line.kind === "link") {
    if (line.internal) {
      return (
        <p className="terminal-output">
          <Link className="terminal-link" to={line.href}>{line.label}</Link>
        </p>
      );
    }
    return (
      <p className="terminal-output">
        <a className="terminal-link" href={line.href} target="_blank" rel="noopener noreferrer">
          {line.label}
        </a>
      </p>
    );
  }
  return <p className="terminal-output">{line.text}</p>;
}

export default function Terminal() {
  const navigate = useNavigate();
  const [entries, setEntries] = useState<Entry[]>(bootEntries);
  const [value, setValue] = useState("");
  const [game, setGame] = useState<QuantumRootKeyState | null>(null);
  const [history, setHistory] = useState<string[]>([]);
  // Index into `history` while browsing with Up/Down; null = not browsing.
  const [historyIndex, setHistoryIndex] = useState<number | null>(null);
  // Tab completion: the matches for the current prefix and where we are in them.
  // First Tab completes to the first match; pressing Tab again cycles.
  const [tabMatches, setTabMatches] = useState<string[]>([]);
  const [tabIndex, setTabIndex] = useState(-1);

  const bodyRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Keep the newest output in view.
  useEffect(() => {
    const body = bodyRef.current;
    if (body !== null) {
      body.scrollTop = body.scrollHeight;
    }
  }, [entries]);

  const focusInput = useCallback(() => {
    inputRef.current?.focus();
  }, []);

  const runCommand = useCallback(
    (raw: string) => {
      const command = raw.trim();
      if (command === "") {
        return;
      }
      const nextHistory = game ? history : [...history, command];
      if (!game) setHistory(nextHistory);
      setHistoryIndex(null);
      setTabMatches([]);
      setTabIndex(-1);

      const turn = game && playQuantumRootKey(game, command);
      const output: CommandResult = turn
        ? { lines: [{ kind: "text", text: turn.message }] }
        : parseCommand(command, { history: nextHistory, data: DATA });
      const { lines, action } = output;
      if (turn) setGame(turn.game);

      if (action?.type === "clear") {
        setEntries([]);
      } else {
        setEntries((prev) => {
          const next: Entry[] = [
            ...prev,
            { id: entryId(), type: "command", command },
            ...(lines.length > 0 ? [{ id: entryId(), type: "output", lines } as Entry] : []),
          ];
          return next.length > MAX_ENTRIES ? next.slice(next.length - MAX_ENTRIES) : next;
        });
      }

      if (action?.type === "navigate") {
        navigate(action.to);
      } else if (action?.type === "open") {
        window.open(action.href, "_blank", "noopener,noreferrer");
      } else if (action?.type === "start-game") {
        setGame(createQuantumRootKey(Math.random()));
      }
    },
    [game, history, navigate],
  );

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      runCommand(value);
      setValue("");
      return;
    }

    if (event.key === "l" && event.ctrlKey) {
      event.preventDefault();
      setEntries([]);
      setTabMatches([]);
      setTabIndex(-1);
      return;
    }

    if (game) return;

    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (history.length === 0) {
        return;
      }
      const nextIndex = historyIndex === null ? history.length - 1 : Math.max(0, historyIndex - 1);
      setHistoryIndex(nextIndex);
      setValue(history[nextIndex]);
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (historyIndex === null) {
        return;
      }
      const nextIndex = historyIndex + 1;
      if (nextIndex >= history.length) {
        setHistoryIndex(null);
        setValue("");
      } else {
        setHistoryIndex(nextIndex);
        setValue(history[nextIndex]);
      }
      return;
    }

    if (event.key === "Tab") {
      // Shift+Tab always moves focus backwards; never trap it for completion.
      if (event.shiftKey) {
        return;
      }
      // Complete the first word only; arguments are left alone.
      const [firstWord, ...rest] = value.split(/\s+/);
      if (rest.length > 0 || firstWord === "") {
        return;
      }
      const prefix = firstWord.toLowerCase();
      // A fresh Tab press (new prefix, or after typing) recomputes matches;
      // a repeat Tab on the same prefix cycles through them.
      const matches =
        tabMatches.length > 0 && tabIndex >= 0 && tabMatches[0].startsWith(prefix)
          ? tabMatches
          : COMMAND_NAMES.filter((c) => c.startsWith(prefix));
      if (matches.length === 0) {
        return;
      }
      // Only swallow Tab when a completion actually applies, so keyboard
      // users can always Tab out of the terminal otherwise.
      event.preventDefault();
      const nextTabIndex = tabMatches === matches ? (tabIndex + 1) % matches.length : 0;
      setTabMatches(matches);
      setTabIndex(nextTabIndex);
      setValue(matches[nextTabIndex]);
    }
  };

  return (
    <div
      className="terminal-body"
      ref={bodyRef}
      onClick={focusInput}
      role="log"
      aria-label="Interactive terminal"
    >
      {entries.map((entry) => {
        if (entry.type === "command") {
          return (
            <p key={entry.id}>
              <span className="terminal-prompt">➜</span>{" "}
              <span className="terminal-command">{entry.command}</span>
            </p>
          );
        }
        if (entry.type === "code") {
          return <FocusJsonBlock key={entry.id} />;
        }
        return (
          <div key={entry.id}>
            {entry.lines.map((line, i) => (
              <OutputLine key={i} line={line} />
            ))}
          </div>
        );
      })}
      <p className="terminal-input-line">
        <span className="terminal-prompt">{game ? "key›" : "➜"}</span>{" "}
        <input
          ref={inputRef}
          className="terminal-input"
          type="text"
          value={value}
          // Monospace font, so the input can size itself to its content and
          // the block cursor below always sits right after the last char.
          // The native caret is hidden (caret-color: transparent in CSS);
          // the ▍ block is the cursor, terminal-style.
          style={{ width: `${Math.max(value.length, 1)}ch` }}
          onChange={(event) => {
            setValue(event.target.value);
            setTabMatches([]);
            setTabIndex(-1);
          }}
          onKeyDown={handleKeyDown}
          aria-label={game
            ? "Quantum Root Key input. Enter a guess or type quit."
            : "Terminal input — type a command, Enter to run, type help for commands"}
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
        />
        <span className="terminal-cursor" aria-hidden="true">▍</span>
      </p>
    </div>
  );
}
