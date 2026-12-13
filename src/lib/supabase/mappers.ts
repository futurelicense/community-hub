import type { Database, Estate, EstateMember, Json } from "./database.types";
import { parseEstateModules } from "@/lib/estate-modules";
import { parseEstateBranding } from "@/lib/estate-branding";

function objectValue(value: Json): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}

export function mapEstate(row: Database["public"]["Tables"]["estates"]["Row"]): Estate {
  return {
    ...row,
    layout: objectValue(row.layout),
    security_rules: objectValue(row.security_rules),
    levy_config: objectValue(row.levy_config),
    modules: parseEstateModules(row.modules),
    branding: parseEstateBranding(row.branding),
  };
}

export function mapMembership(
  row: Database["public"]["Tables"]["estate_members"]["Row"] & {
    estates?: Database["public"]["Tables"]["estates"]["Row"] | null;
  },
): EstateMember & { estates?: Estate } {
  return {
    ...row,
    household: objectValue(row.household),
    estates: row.estates ? mapEstate(row.estates) : undefined,
  };
}
