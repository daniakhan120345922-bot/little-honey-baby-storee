import { createContext, useContext, useEffect, useState } from 'react';
import api from '../lib/api';
import { sendEvent } from '../lib/broadcast';

type Settings = { [key: string]: any };

const SettingsContext = createContext<{ settings: Settings | null; setSettings: (s: Settings) => void }>({ settings: null, setSettings: () => {} });

export const SettingsProvider = ({ children }: any) => {
  const [settings, setSettingsState] = useState<Settings | null>(null);

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await api.get('/settings');
        setSettingsState(res.data);
      } catch (err) {
        console.warn('Failed to load settings, using defaults');
        setSettingsState(null);
      }
    };
    fetch();
  }, []);

  const setSettings = (s: Settings) => {
    setSettingsState(s);
    try {
      sendEvent({ type: 'settings:updated', payload: s });
    } catch (err) {
      // ignore
    }
  };

  return (
    <SettingsContext.Provider value={{ settings, setSettings }}>
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = () => useContext(SettingsContext);
