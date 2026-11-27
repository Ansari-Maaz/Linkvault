import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { DEFAULT_FONT, DEFAULT_PALETTE, PALETTES, PALETTE_STORAGE_KEY } from "@/lib/design-presets";
import { DEFAULT_LOGO } from "@/lib/logo-presets";

type DesignContextValue = {
  palette: string;
  setPalette: (id: string) => void;
  reset: () => void;
};

const Ctx = createContext<DesignContextValue>({
  palette: DEFAULT_PALETTE,
  setPalette: () => {},
  reset: () => {},
});

function applyAttributes(palette: string) {
  const root = document.documentElement;
  root.dataset.palette = palette;
  root.dataset.font = DEFAULT_FONT;
  root.dataset.logo = DEFAULT_LOGO;
}

/** Palette selection, persisted per browser and applied before paint via themeInitScript. */
export function DesignProvider({ children }: { children: ReactNode }) {
  const [palette, setPaletteState] = useState(DEFAULT_PALETTE);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const storedPalette = localStorage.getItem(PALETTE_STORAGE_KEY);
      if (storedPalette && PALETTES.some((p) => p.id === storedPalette))
        setPaletteState(storedPalette);
      // Type and mark are fixed brand defaults now, so drop legacy preferences.
      localStorage.removeItem("lv-font");
      localStorage.removeItem("lv-logo");
    } catch {
      /* storage can be unavailable in private contexts */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    applyAttributes(palette);
  }, [ready, palette]);

  const setPalette = useCallback((id: string) => {
    if (!PALETTES.some((p) => p.id === id)) return;
    try {
      localStorage.setItem(PALETTE_STORAGE_KEY, id);
    } catch {
      /* noop */
    }
    setPaletteState(id);
  }, []);

  const reset = useCallback(() => {
    try {
      localStorage.removeItem(PALETTE_STORAGE_KEY);
      localStorage.removeItem("lv-font");
      localStorage.removeItem("lv-logo");
    } catch {
      /* noop */
    }
    setPaletteState(DEFAULT_PALETTE);
  }, []);

  const value = useMemo(() => ({ palette, setPalette, reset }), [palette, setPalette, reset]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useDesign = () => useContext(Ctx);
