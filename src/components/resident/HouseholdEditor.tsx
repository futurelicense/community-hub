import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
import { Button, Input, Label, Select } from "@/components/AppShell";
import { MobileCard } from "@/components/resident/MobileCard";
import { LoadingRows } from "@/components/states";
import { supabase } from "@/lib/supabase/client";
import type { Json } from "@/lib/supabase/database.types";

type Person = { name: string; relation: string };
type Vehicle = { plate: string; make: string; color: string };
type Household = { household?: Person[]; vehicles?: Vehicle[]; [key: string]: unknown };

const RELATIONS = ["Spouse", "Child", "Parent", "Sibling", "Domestic staff", "Driver", "Other"];

/** Lets a resident keep their household and vehicles up to date; the estate office sees them. */
export function HouseholdEditor() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["my-household"],
    queryFn: async () => {
      const { data: row, error } = await supabase.rpc("get_my_household");
      if (error) throw error;
      return (row ?? {}) as Household;
    },
  });
  const [people, setPeople] = useState<Person[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);

  useEffect(() => {
    if (!data) return;
    setPeople(
      (data.household ?? []).map((p) => ({ name: p.name ?? "", relation: p.relation ?? "Other" })),
    );
    setVehicles(
      (data.vehicles ?? []).map((v) => ({
        plate: v.plate ?? "",
        make: v.make ?? "",
        color: v.color ?? "",
      })),
    );
  }, [data]);

  const save = useMutation({
    mutationFn: async () => {
      // Keep any other details stored with the household (e.g. from onboarding).
      const next: Household = {
        ...(data ?? {}),
        household: people.filter((p) => p.name.trim()),
        vehicles: vehicles.filter((v) => v.plate.trim()),
      };
      const { error } = await supabase.rpc("update_my_household", { p_household: next as Json });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["my-household"] });
      toast.success("Household details saved.");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) return <LoadingRows rows={2} />;

  return (
    <MobileCard className="space-y-5 !p-4">
      <p className="text-sm text-muted-foreground">
        Your estate office can see these details. They help security recognise your household and
        vehicles.
      </p>
      <div className="grid gap-2">
        <Label>People in your home</Label>
        {people.map((p, i) => (
          <div key={i} className="grid grid-cols-[1fr_8.5rem_2.5rem] gap-2">
            <Input
              aria-label="Name"
              placeholder="Full name"
              value={p.name}
              onChange={(e) =>
                setPeople(people.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))
              }
            />
            <Select
              aria-label="Relationship"
              value={p.relation}
              onChange={(e) =>
                setPeople(people.map((x, j) => (j === i ? { ...x, relation: e.target.value } : x)))
              }
            >
              {RELATIONS.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </Select>
            <button
              type="button"
              aria-label="Remove person"
              onClick={() => setPeople(people.filter((_, j) => j !== i))}
              className="grid place-items-center rounded-xl text-muted-foreground hover:text-destructive"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          className="justify-self-start"
          onClick={() => setPeople([...people, { name: "", relation: "Spouse" }])}
        >
          <Plus className="h-3.5 w-3.5" /> Add person
        </Button>
      </div>
      <div className="grid gap-2">
        <Label>Vehicles</Label>
        {vehicles.map((v, i) => (
          <div key={i} className="grid grid-cols-[1fr_1fr_2.5rem] gap-2">
            <Input
              aria-label="Plate number"
              placeholder="Plate · ABC-123-DE"
              value={v.plate}
              onChange={(e) =>
                setVehicles(
                  vehicles.map((x, j) =>
                    j === i ? { ...x, plate: e.target.value.toUpperCase() } : x,
                  ),
                )
              }
            />
            <Input
              aria-label="Make and colour"
              placeholder="Make, colour"
              value={v.make}
              onChange={(e) =>
                setVehicles(vehicles.map((x, j) => (j === i ? { ...x, make: e.target.value } : x)))
              }
            />
            <button
              type="button"
              aria-label="Remove vehicle"
              onClick={() => setVehicles(vehicles.filter((_, j) => j !== i))}
              className="grid place-items-center rounded-xl text-muted-foreground hover:text-destructive"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          className="justify-self-start"
          onClick={() => setVehicles([...vehicles, { plate: "", make: "", color: "" }])}
        >
          <Plus className="h-3.5 w-3.5" /> Add vehicle
        </Button>
      </div>
      <Button className="w-full" onClick={() => save.mutate()} disabled={save.isPending}>
        {save.isPending ? "Saving…" : "Save household"}
      </Button>
    </MobileCard>
  );
}
