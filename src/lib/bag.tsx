import type { BundleLine } from "@/lib/bundles";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type BagLine = { productId: string; sizeMl: number; quantity: number };

type BagContextValue = {
  lines: BagLine[];
  bundles: BundleLine[];
  addBundle: (id: string) => void;
  setBundleQuantity: (id: string, quantity: number) => void;
  count: number;
  ready: boolean;
  add: (productId: string, sizeMl: number, quantity?: number) => void;
  setQuantity: (productId: string, sizeMl: number, quantity: number) => void;
  remove: (productId: string, sizeMl: number) => void;
  clear: () => void;
};

const STORAGE_KEY = "sipora-bag-v1";
export const MAX_QUANTITY = 20;

const BagContext = createContext<BagContextValue | null>(null);

function readStored(): BagLine[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((entry: unknown) => {
      if (typeof entry !== "object" || entry === null) return [];
      const { productId, sizeMl, quantity } = entry as Record<string, unknown>;
      if (typeof productId !== "string" || typeof sizeMl !== "number" || typeof quantity !== "number") return [];
      if (!Number.isInteger(quantity) || quantity < 1) return [];
      return [{ productId, sizeMl, quantity: Math.min(quantity, MAX_QUANTITY) }];
    });
  } catch {
    return [];
  }
}

export function BagProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<BagLine[]>([]);
  const [bundles, setBundles] = useState<BundleLine[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setLines(readStored());
    try {
      const raw = JSON.parse(window.localStorage.getItem("sipora-bundle-bag-v1") || "[]");
      if (Array.isArray(raw)) setBundles(raw.filter((l: BundleLine) => l && typeof l.bundleId === "string" && Number.isInteger(l.quantity) && l.quantity > 0 && l.quantity <= MAX_QUANTITY));
    } catch { /* unavailable storage */ }
    setReady(true);
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) setLines(readStored());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      // storage can be unavailable (private mode); the bag then lasts for this visit only
    }
  }, [lines, ready]);

  useEffect(() => {
    if (!ready) return;
    try { window.localStorage.setItem("sipora-bundle-bag-v1", JSON.stringify(bundles)); } catch { /* unavailable storage */ }
  }, [bundles, ready]);
  const addBundle = useCallback((id: string) => {
    setBundles(current => current.some(l => l.bundleId === id)
      ? current.map(l => l.bundleId === id ? { ...l, quantity: Math.min(MAX_QUANTITY, l.quantity + 1) } : l)
      : [...current, { bundleId: id, quantity: 1 }]);
  }, []);
  const setBundleQuantity = useCallback((id: string, quantity: number) => {
    setBundles(current => quantity < 1 ? current.filter(l => l.bundleId !== id) : current.map(l => l.bundleId === id ? { ...l, quantity: Math.min(MAX_QUANTITY, quantity) } : l));
  }, []);
  const add = useCallback((productId: string, sizeMl: number, quantity = 1) => {
    setLines((current) => {
      const existing = current.find((l) => l.productId === productId && l.sizeMl === sizeMl);
      if (!existing) return [...current, { productId, sizeMl, quantity: Math.min(quantity, MAX_QUANTITY) }];
      return current.map((l) =>
        l === existing ? { ...l, quantity: Math.min(l.quantity + quantity, MAX_QUANTITY) } : l,
      );
    });
  }, []);

  const setQuantity = useCallback((productId: string, sizeMl: number, quantity: number) => {
    setLines((current) =>
      quantity < 1
        ? current.filter((l) => !(l.productId === productId && l.sizeMl === sizeMl))
        : current.map((l) =>
            l.productId === productId && l.sizeMl === sizeMl
              ? { ...l, quantity: Math.min(quantity, MAX_QUANTITY) }
              : l,
          ),
    );
  }, []);

  const remove = useCallback((productId: string, sizeMl: number) => {
    setLines((current) => current.filter((l) => !(l.productId === productId && l.sizeMl === sizeMl)));
  }, []);

  const clear = useCallback(() => { setLines([]); setBundles([]); }, []);

  const value = useMemo<BagContextValue>(
    () => ({
      lines, bundles, addBundle, setBundleQuantity,
      count: lines.reduce((sum, l) => sum + l.quantity, 0) + bundles.reduce((sum,l) => sum+l.quantity,0),
      ready,
      add,
      setQuantity,
      remove,
      clear,
    }),
    [lines, bundles, addBundle, setBundleQuantity, ready, add, setQuantity, remove, clear],
  );

  return <BagContext.Provider value={value}>{children}</BagContext.Provider>;
}

export function useBag(): BagContextValue {
  const value = useContext(BagContext);
  if (!value) throw new Error("useBag must be used inside BagProvider");
  return value;
}
