import { useEffect, useRef, useState } from 'react';
import { GITHUB_PROFILE_URL } from '../data/projects';
import { CoreAppId, LanguageId, ProjectItem, ThemeId } from '../types/os';

interface TerminalAppProps {
  projects: ProjectItem[];
  theme: ThemeId;
  language: LanguageId;
  onLaunchApp: (appId: CoreAppId) => void;
  onOpenProjectWindow: (projectId: string) => void;
  onChangeTheme: (theme: ThemeId) => void;
  onChangeLanguage: (lang: LanguageId) => void;
}

interface LineEntry {
  id: number;
  kind: 'cmd' | 'out' | 'err';
  text: string;
}

const APP_ALIASES: Record<string, CoreAppId> = {
  projects: 'projects',
  computer: 'computer',
  browser: 'browser',
  explorer: 'browser',
  pictures: 'pictures',
  media: 'media',
  player: 'media',
  terminal: 'terminal',
  controlpanel: 'controlpanel',
  settings: 'settings',
  display: 'settings',
  aboutme: 'aboutMe',
  about: 'about',
  notepad: 'notepad',
  calculator: 'calculator',
  calc: 'calculator',
  recycle: 'recycle',
};

export function TerminalApp({
  projects,
  theme,
  language,
  onLaunchApp,
  onOpenProjectWindow,
  onChangeTheme,
  onChangeLanguage,
}: TerminalAppProps) {
  const [lines, setLines] = useState<LineEntry[]>([
    { id: 1, kind: 'out', text: 'LIMA OS Command Shell — Phase 2' },
    { id: 2, kind: 'out', text: 'Type "help" to list available commands.' },
  ]);
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState<number | null>(null);
  const nextIdRef = useRef(3);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [lines]);

  const append = (entries: Omit<LineEntry, 'id'>[]) => {
    setLines((prev) => [
      ...prev,
      ...entries.map((entry) => ({
        ...entry,
        id: nextIdRef.current++,
      })),
    ]);
  };

  const runCommand = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;

    setHistory((prev) => [trimmed, ...prev].slice(0, 50));
    setHistoryIdx(null);

    const [cmdRaw, ...rest] = trimmed.split(/\s+/);
    const cmd = cmdRaw.toLowerCase();
    const arg = rest.join(' ');

    if (cmd === 'clear' || cmd === 'cls') {
      setLines([]);
      return;
    }

    const header: Omit<LineEntry, 'id'> = { kind: 'cmd', text: `LIMA:\\> ${trimmed}` };

    if (cmd === 'help') {
      append([
        header,
        {
          kind: 'out',
          text: [
            'help                    Show this command reference',
            'ls | dir                List desktop applications',
            'projects                List curated and imported projects',
            'cat <project name>      Show project metadata and links',
            'open <app|project>      Launch an application or project window',
            'theme <sapphire|silver|olive>   Change active desktop theme',
            'lang <en|uz>            Switch UI language (English / Uzbek)',
            'github                  Show public GitHub profile URL',
            'date                    Display current local date and time',
            'whoami                  Display current session identity',
            'uname                   Show LIMA OS environment details',
            'echo <text>             Print text to console',
            'clear | cls             Clear terminal output',
          ].join('\n'),
        },
      ]);
      return;
    }

    if (cmd === 'ls' || cmd === 'dir') {
      append([
        header,
        {
          kind: 'out',
          text: Object.keys(APP_ALIASES).filter((k) => !['explorer', 'player', 'display', 'calc'].includes(k)).join('   '),
        },
      ]);
      return;
    }

    if (cmd === 'projects') {
      append([
        header,
        {
          kind: 'out',
          text: projects
            .map((p, idx) => `${String(idx + 1).padStart(2, ' ')}. ${p.title}${p.liveUrl ? `  [${p.liveUrl}]` : p.repoUrl ? `  [${p.repoUrl}]` : ''}`)
            .join('\n'),
        },
      ]);
      return;
    }

    if (cmd === 'cat') {
      if (!arg) {
        append([header, { kind: 'err', text: 'Usage: cat <project name>' }]);
        return;
      }
      const match = projects.find((p) => p.title.toLowerCase().includes(arg.toLowerCase()));
      if (!match) {
        append([header, { kind: 'err', text: `Project not found: ${arg}` }]);
        return;
      }
      append([
        header,
        {
          kind: 'out',
          text: [
            `Title:   ${match.title}`,
            `Source:  ${match.source}`,
            `Status:  ${match.status}`,
            `Website: ${match.liveUrl ?? '(not provided)'}`,
            `Repo:    ${match.repoUrl ?? '(not provided)'}`,
            `Tags:    ${match.tags.length ? match.tags.join(', ') : '(not provided)'}`,
            match.summary ? `Summary: ${match.summary}` : 'Summary: (not provided)',
          ].join('\n'),
        },
      ]);
      return;
    }

    if (cmd === 'open') {
      if (!arg) {
        append([header, { kind: 'err', text: 'Usage: open <app or project name>' }]);
        return;
      }
      const alias = APP_ALIASES[arg.toLowerCase().replace(/\s+/g, '')];
      if (alias) {
        onLaunchApp(alias);
        append([header, { kind: 'out', text: `Opened ${alias}.` }]);
        return;
      }
      const proj = projects.find((p) => p.title.toLowerCase().includes(arg.toLowerCase()));
      if (proj) {
        onOpenProjectWindow(proj.id);
        append([header, { kind: 'out', text: `Opened project window: ${proj.title}` }]);
        return;
      }
      append([header, { kind: 'err', text: `Unknown app or project: ${arg}` }]);
      return;
    }

    if (cmd === 'theme') {
      const next = arg.toLowerCase();
      if (next === 'sapphire' || next === 'silver' || next === 'olive') {
        onChangeTheme(next);
        append([header, { kind: 'out', text: `Theme set to ${next}.` }]);
      } else {
        append([header, { kind: 'err', text: 'Usage: theme <sapphire|silver|olive>' }]);
      }
      return;
    }

    if (cmd === 'lang') {
      const next = arg.toLowerCase();
      if (next === 'en' || next === 'uz') {
        onChangeLanguage(next);
        append([header, { kind: 'out', text: `Language set to ${next.toUpperCase()}.` }]);
      } else {
        append([header, { kind: 'err', text: 'Usage: lang <en|uz>' }]);
      }
      return;
    }

    if (cmd === 'github') {
      append([header, { kind: 'out', text: GITHUB_PROFILE_URL }]);
      return;
    }

    if (cmd === 'date') {
      append([header, { kind: 'out', text: new Date().toString() }]);
      return;
    }

    if (cmd === 'whoami') {
      append([header, { kind: 'out', text: 'lima-visitor (public session)' }]);
      return;
    }

    if (cmd === 'uname') {
      append([
        header,
        {
          kind: 'out',
          text: `LIMA OS · Theme: ${theme} · Language: ${language.toUpperCase()} · Viewport: ${window.innerWidth}x${window.innerHeight}`,
        },
      ]);
      return;
    }

    if (cmd === 'echo') {
      append([header, { kind: 'out', text: arg }]);
      return;
    }

    append([
      header,
      { kind: 'err', text: `'${cmdRaw}' is not recognized. Type "help" for commands.` },
    ]);
  };

  return (
    <div
      className="flex h-full flex-col bg-[#0f1722] p-3 font-mono text-xs text-[#d6e4f2] select-text"
      onClick={() => inputRef.current?.focus()}
    >
      <div className="flex-1 overflow-y-auto whitespace-pre-wrap leading-relaxed space-y-1.5 pr-1">
        {lines.map((line) => (
          <div
            key={line.id}
            className={
              line.kind === 'cmd'
                ? 'text-[#85e875] font-medium'
                : line.kind === 'err'
                  ? 'text-[#ff8a7a]'
                  : 'text-[#d6e4f2]'
            }
          >
            {line.text}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          runCommand(input);
          setInput('');
        }}
        className="mt-2 flex items-center gap-2 border-t border-[#233247] pt-2"
      >
        <span className="shrink-0 text-[#85e875]">LIMA:\&gt;</span>
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowUp' && history.length > 0) {
              e.preventDefault();
              const next = historyIdx === null ? 0 : Math.min(history.length - 1, historyIdx + 1);
              setHistoryIdx(next);
              setInput(history[next]);
            } else if (e.key === 'ArrowDown' && historyIdx !== null) {
              e.preventDefault();
              const next = historyIdx - 1;
              if (next < 0) {
                setHistoryIdx(null);
                setInput('');
              } else {
                setHistoryIdx(next);
                setInput(history[next]);
              }
            }
          }}
          autoFocus
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          aria-label="Terminal command input"
          className="min-w-0 flex-1 bg-transparent font-mono text-xs text-white focus:outline-none"
        />
      </form>
    </div>
  );
}
