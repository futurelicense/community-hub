import { Input, Select } from "@/components/AppShell";
import { useUnitLabels } from "@/hooks/useEstateSetup";

/**
 * Unit picker: a list when the estate has a unit registry (so units are spelled one way),
 * free text otherwise.
 */
export function UnitField({
  value,
  onChange,
  placeholder = "Unit, e.g. Block C, 14B",
  className,
  autoFocus,
  ariaLabel = "Unit",
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  autoFocus?: boolean;
  ariaLabel?: string;
}) {
  const { data: units = [] } = useUnitLabels();
  if (units.length === 0) {
    return (
      <Input
        aria-label={ariaLabel}
        autoFocus={autoFocus}
        className={className}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
    );
  }
  const known = units.some((u) => u.label === value);
  const blocks = [...new Set(units.map((u) => u.block ?? ""))];
  return (
    <Select
      aria-label={ariaLabel}
      autoFocus={autoFocus}
      className={className}
      value={known ? value : ""}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="">Choose a unit…</option>
      {value && !known && value !== "—" && <option value={value}>{value} (not on list)</option>}
      {blocks.map((block) => {
        const options = units
          .filter((u) => (u.block ?? "") === block)
          .map((u) => (
            <option key={u.label} value={u.label}>
              {u.label}
            </option>
          ));
        return block ? (
          <optgroup key={block} label={block}>
            {options}
          </optgroup>
        ) : (
          options
        );
      })}
    </Select>
  );
}
