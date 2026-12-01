/**
 * useSettings — React hook for reading and persisting extension settings.
 */

import { useState, useEffect, useCallback } from 'react';
import { DEFAULT_SETTINGS, getSettings, saveSettings } from '../services/storage.service';
import type { Settings } from '../types';

interface UseSettingsReturn {
  settings: Settings;
  updateSettings: (patch: Partial<Settings>) => Promise<void>;
  isLoading: boolean;
}

export function useSettings(): UseSettingsReturn {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    getSettings()
      .then(setSettings)
      .finally(() => setIsLoading(false));
  }, []);

  const updateSettings = useCallback(async (patch: Partial<Settings>) => {
    await saveSettings(patch);
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  return { settings, updateSettings, isLoading };
}
