import { useState, useEffect } from 'react';

export type Preset = {
  id: string;
  name: string;
  code: string;
};

const STORAGE_KEY = 'strudel-composer-presets';

function load(): Preset[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
  } catch {
    return [];
  }
}

export function usePresets() {
  const [presets, setPresets] = useState<Preset[]>(load);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(presets));
  }, [presets]);

  const savePreset = (name: string, code: string) => {
    const preset: Preset = { id: crypto.randomUUID(), name: name.trim(), code };
    setPresets((prev) => [...prev, preset]);
  };

  const deletePreset = (id: string) => {
    setPresets((prev) => prev.filter((p) => p.id !== id));
  };

  return { presets, savePreset, deletePreset };
}
