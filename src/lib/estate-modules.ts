export type EstateModules = {
  marketplace: boolean;
  artisans: boolean;
  governance: boolean;
  discussions: boolean;
};

const DEFAULT_MODULES: EstateModules = {
  marketplace: true,
  artisans: true,
  governance: true,
  discussions: true,
};

export function parseEstateModules(raw: unknown): EstateModules {
  if (!raw || typeof raw !== "object") return { ...DEFAULT_MODULES };
  const m = raw as Record<string, unknown>;
  return {
    marketplace: m.marketplace !== false,
    artisans: m.artisans !== false,
    governance: m.governance !== false,
    discussions: m.discussions !== false,
  };
}

export function isModuleEnabled(modules: EstateModules, key: keyof EstateModules): boolean {
  return modules[key] !== false;
}
