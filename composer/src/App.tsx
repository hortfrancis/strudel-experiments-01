import { useState, useEffect, useRef } from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { javascript } from '@codemirror/lang-javascript';
import type { EditorView } from '@codemirror/view';
import engine from './engine';
import { usePresets } from './usePresets';
import { useSamples } from './useSamples';

const DEFAULT_CODE = `// Strudel pattern — uses built-in synth (no samples needed)
note("c3 [e3 g3] b3 a3").s("triangle")`;

const SAMPLER_URL = 'http://localhost:5432';

/** Resolve duration (ms) of the first sample referenced in the code.
 *  Extracts the first sound("name") token, looks it up in the sampler
 *  map, then loads the file into a temporary Audio element.
 *  Falls back to 10 s if anything fails. */
async function detectSampleDuration(code: string): Promise<number> {
  const FALLBACK = 10_000;
  const match = code.match(/sound\s*\(\s*["']([^"'/\s]+)["']/);
  if (!match) return FALLBACK;
  try {
    const map: Record<string, string[]> = await fetch(SAMPLER_URL).then((r) => r.json());
    const files = map[match[1]];
    if (!files?.length) return FALLBACK;
    const url = SAMPLER_URL + files[0];
    return await new Promise<number>((resolve) => {
      const audio = new Audio(url);
      const t = setTimeout(() => resolve(FALLBACK), 5_000);
      audio.addEventListener('loadedmetadata', () => { clearTimeout(t); resolve(audio.duration * 1000); });
      audio.addEventListener('error', () => { clearTimeout(t); resolve(FALLBACK); });
    });
  } catch {
    return FALLBACK;
  }
}

export function App() {
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [code, setCode] = useState(DEFAULT_CODE);
  const [bpm, setBpm] = useState(120);
  const [bpmInput, setBpmInput] = useState('120');
  const [bpmError, setBpmError] = useState<string | null>(null);
  const bpmInputRef = useRef<HTMLInputElement>(null);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const playOnceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const editorViewRef = useRef<EditorView | null>(null);
  const [newPresetName, setNewPresetName] = useState('');

  /** Insert text at the current cursor position (or replace selection). */
  const insertAtCursor = (text: string) => {
    const view = editorViewRef.current;
    if (!view) {
      setCode((prev) => prev + '\n' + text);
      return;
    }
    const { from, to } = view.state.selection.main;
    view.dispatch({
      changes: { from, to, insert: text },
      selection: { anchor: from + text.length },
    });
    view.focus();
  };

  /**
   * Add a sound("name") call to the editor as a stack item so all clicked
   * sounds play simultaneously.
   *
   * Rules:
   *  1. Empty / comment-only editor  →  set to  sound("name")
   *  2. Already a stack(…) call      →  append  sound("name") before closing )
   *  3. Any other expression         →  wrap in  stack(<expr>, sound("name"))
   */
  const addSoundToStack = (name: string) => {
    const snippet = `sound("${name}")`;
    // Strip comments to figure out what "real" code is present
    const stripped = code
      .replace(/\/\/[^\n]*/g, '')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .trim();

    if (!stripped) {
      setCode(snippet);
      return;
    }

    if (/^stack\s*\(/s.test(stripped) && stripped.endsWith(')')) {
      // Already a stack — insert new item before the final closing paren
      const lastClose = code.lastIndexOf(')');
      const before = code.slice(0, lastClose).trimEnd();
      const after = code.slice(lastClose);
      const sep = before.endsWith(',') ? '' : ',';
      setCode(`${before}${sep}\n  ${snippet}\n${after}`);
      return;
    }

    // Wrap everything in stack, preserving any leading comments
    const commentBlock = code.match(/^((?:[ \t]*\/\/[^\n]*\n)*)([\s\S]*)$/);
    const leading = commentBlock?.[1] ?? '';
    const body = (commentBlock?.[2] ?? code).trim();
    setCode(`${leading}stack(\n  ${body},\n  ${snippet}\n)`);
  };

  const { presets, savePreset, deletePreset } = usePresets();
  const { sounds, loading: soundsLoading, refresh: refreshSounds } = useSamples();

  // ── Sound generation ──────────────────────────────────────────────────────
  const [genPrompt, setGenPrompt] = useState('');
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  const handleGenerate = async () => {
    const prompt = genPrompt.trim();
    if (!prompt) return;
    setGenerating(true);
    setGenError(null);
    try {
      const res = await fetch('/api/generate-sound', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt }),
      });
      const data: { key?: string; error?: string } = await res.json();
      if (!res.ok) throw new Error(data.error ?? `HTTP ${res.status}`);
      setGenPrompt('');
      // Refresh the sidebar list and re-register the new sample with Strudel
      // so it's playable immediately without restarting the engine.
      await refreshSounds();
      await engine.reloadSamples();
    } catch (e) {
      setGenError(e instanceof Error ? e.message : String(e));
    } finally {
      setGenerating(false);
    }
  };

  // Collect Strudel's internal log events (e.g. "sound bd not found")
  // into the Output panel so they're visible without opening DevTools.
  const seenErrors = useRef(new Set<string>());
  useEffect(() => {
    const handler = (e: Event) => {
      const { message, type } = (e as CustomEvent<{ message: string; type?: string }>).detail;
      if (type === 'error' || message.toLowerCase().includes('error')) {
        const key = message.slice(0, 120);
        if (!seenErrors.current.has(key)) {
          seenErrors.current.add(key);
          setError((prev) => (prev ? `${prev}\n${message}` : message));
        }
      }
    };
    document.addEventListener('strudel.log', handler);
    return () => document.removeEventListener('strudel.log', handler);
  }, []);

  const handleEnableAudio = async () => {
    try {
      await engine.init();
      setAudioEnabled(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const handlePlay = async () => {
    setError(null);
    seenErrors.current.clear();
    try {
      await engine.play(code, bpm);
      setPlaying(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setPlaying(false);
    }
  };

  const handleStop = () => {
    if (playOnceTimer.current !== null) {
      clearTimeout(playOnceTimer.current);
      playOnceTimer.current = null;
    }
    engine.stop();
    setPlaying(false);
  };

  const playOnce = async (target: string) => {
    setError(null);
    seenErrors.current.clear();
    if (playOnceTimer.current !== null) {
      clearTimeout(playOnceTimer.current);
      playOnceTimer.current = null;
      engine.stop();
    }
    try {
      const durationMs = await detectSampleDuration(target);
      await engine.play(target, bpm);
      setPlaying(true);
      playOnceTimer.current = setTimeout(() => {
        engine.stop();
        setPlaying(false);
        playOnceTimer.current = null;
      }, durationMs + 300); // 300 ms tail buffer
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setPlaying(false);
    }
  };

  const handlePlayOnce = () => playOnce(code);

  const handleSave = () => {
    const name = newPresetName.trim();
    if (!name) return;
    savePreset(name, code);
    setNewPresetName('');
  };

  const handleBpmFocus = () => {
    setBpmError(null);
    bpmInputRef.current?.select();
  };

  const handleBpmChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setBpmInput(e.target.value);
    setBpmError(null);
  };

  const handleBpmKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      const next = Math.min(400, bpm + 10);
      setBpm(next);
      setBpmInput(String(next));
      setBpmError(null);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = Math.max(20, bpm - 10);
      setBpm(next);
      setBpmInput(String(next));
      setBpmError(null);
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      const raw = bpmInput.trim();
      const n = Number(raw);
      if (raw === '' || !Number.isFinite(n)) {
        setBpmError('Enter a number');
        setBpmInput(String(bpm));
        return;
      }
      const rounded = Math.round(n);
      if (rounded < 20 || rounded > 400) {
        setBpmError('BPM must be 20–400');
        setBpmInput(String(bpm));
        return;
      }
      setBpm(rounded);
      setBpmInput(String(rounded));
      setBpmError(null);
    }
  };

  const handleBpmBlur = () => {
    setBpmInput(String(bpm));
    setBpmError(null);
  };

  return (
    <div className="app">
      {!audioEnabled && (
        <div className="audio-gate">
          <button className="btn-primary btn-large" onClick={handleEnableAudio}>
            Enable Audio
          </button>
        </div>
      )}

      <div className="layout">
        {/* ── Left: preset list ── */}
        <aside className="panel panel-presets">
          <h2 className="panel-title">Presets</h2>

          <div className="preset-save">
            <input
              className="input"
              value={newPresetName}
              onChange={(e) => setNewPresetName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSave()}
              placeholder="Preset name…"
            />
            <button className="btn-secondary" onClick={handleSave}>
              Save
            </button>
          </div>

          <ul className="preset-list">
            {presets.map((p) => (
              <li key={p.id} className="preset-item">
                <button
                  className="preset-name"
                  onClick={() => setCode(p.code)}
                  title={p.name}
                >
                  {p.name}
                </button>
                <button
                  className="preset-delete"
                  onClick={() => deletePreset(p.id)}
                  aria-label="Delete preset"
                >
                  ×
                </button>
              </li>
            ))}
          </ul>

          {/* ── Sounds section ── */}
          <div className="sounds-header">
            <span className="panel-title sounds-title">Sounds</span>
            <button
              className="btn-refresh"
              onClick={refreshSounds}
              disabled={soundsLoading}
              title="Refresh sounds"
            >
              ↺
            </button>
          </div>
          {/* ── Generate form ── */}
          <div className="sounds-generate">
            <input
              className="input sounds-gen-input"
              value={genPrompt}
              onChange={(e) => setGenPrompt(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && !generating && genPrompt.trim() && handleGenerate()}
              placeholder="Describe a sound…"
              disabled={generating}
            />
            <button
              className="btn-secondary sounds-gen-btn"
              onClick={handleGenerate}
              disabled={generating || !genPrompt.trim()}
              title="Generate via ElevenLabs"
            >
              {generating ? '…' : 'Generate'}
            </button>
          </div>
          {genError && <p className="sounds-gen-error">{genError}</p>}

          <ul className="sounds-list">
            {soundsLoading && (
              <li className="sounds-empty">Loading…</li>
            )}
            {!soundsLoading && sounds.length === 0 && (
              <li className="sounds-empty">No sounds found</li>
            )}
            {!soundsLoading && sounds.map((s) => (
              <li key={s} className="sounds-item">
                <button
                  className="sounds-name"
                  onClick={() => addSoundToStack(s)}
                  title={`Add sound("${s}") to stack`}
                >
                  {s}
                </button>
                <button
                  className="sounds-play"
                  onClick={() => audioEnabled && playOnce(`sound("${s}")`)}
                  disabled={!audioEnabled || playing}
                  title={audioEnabled ? `Play ${s} once` : 'Enable audio first'}
                  aria-label={`Play ${s}`}
                >
                  ▶
                </button>
              </li>
            ))}
          </ul>
        </aside>

        {/* ── Centre: editor + transport ── */}
        <main className="panel panel-editor">
          <CodeMirror
            value={code}
            onChange={setCode}
            onCreateEditor={(view) => { editorViewRef.current = view; }}
            extensions={[javascript()]}
            theme="dark"
            className="editor"
            height="100%"
            basicSetup={{ lineNumbers: true, foldGutter: false }}
          />

          <div className="transport">
            <button
              className="btn-primary"
              onClick={handlePlay}
              disabled={!audioEnabled || playing}
            >
              ▶ Play
            </button>
            <button
              className="btn-secondary"
              onClick={handlePlayOnce}
              disabled={!audioEnabled || playing}
              title="Play once then auto-stop"
            >
              ▶ Once
            </button>
            <button
              className="btn-secondary"
              onClick={handleStop}
              disabled={!playing}
            >
              ■ Stop
            </button>
            <div className="bpm-wrap">
              <label className="bpm-label">
                BPM
                <input
                  ref={bpmInputRef}
                  type="text"
                  inputMode="numeric"
                  className={`input bpm-input ${bpmError ? 'bpm-input-error' : ''}`}
                  value={bpmInput}
                  onFocus={handleBpmFocus}
                  onChange={handleBpmChange}
                  onKeyDown={handleBpmKeyDown}
                  onBlur={handleBpmBlur}
                />
                <span
                  className={`bpm-value bpm-value-${bpm < 50 ? 'green' : bpm < 100 ? 'blue' : bpm < 150 ? 'yellow' : 'orange'}`}
                >
                  {bpm}
                </span>
              </label>
              {bpmError && <span className="bpm-error">{bpmError}</span>}
            </div>
          </div>
        </main>

        {/* ── Right: error panel ── */}
        <aside className="panel panel-errors">
          <div className="panel-title-row">
            <h2 className="panel-title">Output</h2>
            {error && (
              <button
                className="btn-copy"
                onClick={() => navigator.clipboard.writeText(`[composer-error]: ${error}`)}
                title="Copy to clipboard"
              >
                Copy
              </button>
            )}
          </div>
          {error ? (
            <pre className="error-text">{error}</pre>
          ) : (
            <span className="no-error">No errors</span>
          )}
        </aside>
      </div>
    </div>
  );
}
