import { useMemo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { isModuleEnabled, parseEstateModules, type EstateModules } from "@/lib/estate-modules";

export function useEstateModules(): EstateModules {
  const { estate } = useAuth();
  return useMemo(() => parseEstateModules(estate?.modules), [estate?.modules]);
}

export function useHasModule(key: keyof EstateModules): boolean {
  const modules = useEstateModules();
  return isModuleEnabled(modules, key);
}
