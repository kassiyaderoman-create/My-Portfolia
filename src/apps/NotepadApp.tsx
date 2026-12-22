import { useState } from 'react';
import { Download, FilePlus, WrapText } from 'lucide-react';

interface NotepadAppProps {
  text: string;
  onChangeText: (value: string) => void;
}

export function NotepadApp({ text, onChangeText }: NotepadAppProps) {
  const [wordWrap, setWordWrap] = useState(true);
  const [fontSize, setFontSize] = useState<12 | 14 | 16>(14);
  const [confirmClear, setConfirmClear] = useState(false);

  const lines = text.split('\n').length;
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const chars = text.length;

  const handleDownload = () => {
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'lima-notes.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex h-full flex-col bg-[var(--lima-window-bg)] text-[var(--lima-text)]">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-[var(--lima-divider)] bg-[var(--lima-window-subtle)] px-2.5 py-1.5 text-xs">
        {confirmClear ? (
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-[var(--lima-text-muted)]">Clear document?</span>
            <button
              type="button"
              onClick={() => {
                onChangeText('');
                setConfirmClear(false);
              }}
              className="lima-btn-primary rounded-[3px] px-2 py-0.5 text-[11px]"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => setConfirmClear(false)}
              className="lima-btn rounded-[3px] px-2 py-0.5 text-[11px]"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="lima-btn flex items-center gap-1 rounded-[3px] px-2 py-1 text-xs"
          >
            <FilePlus className="h-3.5 w-3.5" />
            <span>New</span>
          </button>
        )}

        <button
          type="button"
          onClick={handleDownload}
          className="lima-btn flex items-center gap-1 rounded-[3px] px-2 py-1 text-xs"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Download .txt</span>
        </button>

        <button
          type="button"
          onClick={() => setWordWrap((w) => !w)}
          className={`lima-btn flex items-center gap-1 rounded-[3px] px-2 py-1 text-xs ${
            wordWrap ? 'ring-1 ring-[var(--lima-accent)]' : ''
          }`}
        >
          <WrapText className="h-3.5 w-3.5" />
          <span>Wrap: {wordWrap ? 'On' : 'Off'}</span>
        </button>

        <div className="ml-auto flex items-center gap-1.5">
          <span className="text-[11px] text-[var(--lima-text-muted)]">Size</span>
          <select
            value={fontSize}
            onChange={(e) => setFontSize(Number(e.target.value) as 12 | 14 | 16)}
            aria-label="Font size"
            className="rounded-[2px] border border-[var(--lima-btn-border)] bg-white px-1.5 py-0.5 text-xs"
          >
            <option value={12}>12px</option>
            <option value={14}>14px</option>
            <option value={16}>16px</option>
          </select>
        </div>
      </div>

      {/* Text area */}
      <textarea
        value={text}
        onChange={(e) => onChangeText(e.target.value)}
        spellCheck={false}
        style={{ fontSize: `${fontSize}px` }}
        aria-label="Notepad text editor"
        className={`flex-1 resize-none border-0 bg-white p-3 font-mono leading-relaxed text-[#1a2029] focus:outline-none ${
          wordWrap ? 'whitespace-pre-wrap' : 'whitespace-pre overflow-x-auto'
        }`}
      />

      {/* Footer stats */}
      <div className="flex items-center justify-between border-t border-[var(--lima-divider)] bg-[var(--lima-window-bg)] px-3 py-1 font-mono text-[11px] tabular-nums text-[var(--lima-text-muted)]">
        <span>Saved locally</span>
        <span>
          {lines} {lines === 1 ? 'line' : 'lines'} · {words} {words === 1 ? 'word' : 'words'} · {chars} chars
        </span>
      </div>
    </div>
  );
}
