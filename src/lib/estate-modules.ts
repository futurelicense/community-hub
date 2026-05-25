export type EstateModules = {
  marketplace: boolean;
  artisans: boolean;
};

const DEFAULT_MODULES: EstateModules = {
  marketplace: true,
  artisans: true,
};

export function parseEstateModules(raw: unknown): EstateModules {
  if (!raw || typeof raw !== "object") return { ...DEFAULT_MODULES };
  const m = raw as Record<string, unknown>;
  return {
    marketplace: m.marketplace !== false,
    artisans: m.artisans !== false,
  };
}

export function isModuleEnabled(modules: EstateModules, key: keyof EstateModules): boolean {
  return modules[key] !== false;
}
