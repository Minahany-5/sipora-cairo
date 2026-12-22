import { createContext, useContext, type ReactNode } from "react";

import { FALLBACK_SETTINGS, type StoreSettings } from "@/lib/queries";

const SettingsContext = createContext<StoreSettings>(FALLBACK_SETTINGS);

export function SettingsProvider({ value, children }: { value: StoreSettings; children: ReactNode }) {
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): StoreSettings {
  return useContext(SettingsContext);
}
