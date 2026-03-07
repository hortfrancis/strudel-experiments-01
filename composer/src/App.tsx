import { useState, useEffect, useRef } from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { javascript } from '@codemirror/lang-javascript';
import engine from './engine';
import { usePresets } from './usePresets';

const DEFAULT_CODE = `// Strudel pattern — uses built-in synth (no samples needed)
note("c3 [e3 g3] b3 a3").s("triangle")`;

export function App() {
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [code, setCode] = useState(DEFAULT_CODE);
  const [bpm, setBpm] = useState(120);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newPresetName, setNewPresetName] = useState('');

  const { presets, savePreset, deletePreset } = usePresets();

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
    engine.stop();
    setPlaying(false);
  };

  const handleSave = () => {
    const name = newPresetName.trim();
    if (!name) return;
    savePreset(name, code);
    setNewPresetName('');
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
        </aside>

        {/* ── Centre: editor + transport ── */}
        <main className="panel panel-editor">
          <CodeMirror
            value={code}
            onChange={setCode}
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
              onClick={handleStop}
              disabled={!playing}
            >
              ■ Stop
            </button>
            <label className="bpm-label">
              BPM
              <input
                type="number"
                className="input bpm-input"
                value={bpm}
                min={20}
                max={400}
                onChange={(e) => setBpm(Math.max(20, Math.min(400, Number(e.target.value))))}
              />
            </label>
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
