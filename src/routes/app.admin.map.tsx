import { toast } from "sonner";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AdminCard, AdminShell } from "@/components/admin/AdminShell";
import { EstateGeoMap } from "@/components/admin/EstateGeoMap";
import { requirePlatformAdmin } from "@/lib/guards";
import { usePlatformGeomap, useUpdateEstateGeofence } from "@/hooks/useMemberLocation";
import { usePlatformEstates } from "@/hooks/usePlatformAdmin";
import { forwardGeocode } from "@/lib/location";
import { Button, Input, Label, Select } from "@/components/AppShell";
import { MapPin, RefreshCw } from "lucide-react";

export const Route = createFileRoute("/app/admin/map")({
  beforeLoad: () => requirePlatformAdmin(),
  component: AdminGodEyeMap,
});

function AdminGodEyeMap() {
  const [activeMinutes, setActiveMinutes] = useState(15);
  const [selectedEstateId, setSelectedEstateId] = useState<string | null>(null);
  const [showOutsideOnly, setShowOutsideOnly] = useState(false);
  const [geocodeEstateId, setGeocodeEstateId] = useState("");
  const [geocodeQuery, setGeocodeQuery] = useState("");
  const [radiusM, setRadiusM] = useState("800");

  const { data, isLoading, refetch, isFetching } = usePlatformGeomap(activeMinutes);
  const { data: estates = [] } = usePlatformEstates();
  const updateGeofence = useUpdateEstateGeofence();

  const geocodeEstate = async () => {
    if (!geocodeEstateId || !geocodeQuery.trim()) return;
    const hit = await forwardGeocode(geocodeQuery);
    if (!hit) {
      toast.success("Could not geocode that address. Check VITE_LOCATIONIQ_KEY.");
      return;
    }
    await updateGeofence.mutateAsync({
      estateId: geocodeEstateId,
      latitude: hit.lat,
      longitude: hit.lon,
      radiusM: Number(radiusM) || 500,
    });
    toast.success(`Pinned ${hit.label}`);
    void refetch();
  };

  return (
    <AdminShell
      title="God-eye map"
      subtitle="All onboarded estates, live resident positions, and off-site distance pipeline"
      breadcrumbs={[{ label: "Admin", to: "/app/admin" }, { label: "Map" }]}
      actions={
        <Button variant="outline" onClick={() => refetch()} disabled={isFetching}>
          <RefreshCw className={"h-4 w-4 " + (isFetching ? "animate-spin" : "")} /> Refresh
        </Button>
      }
    >
      <AdminCard className="mb-4">
        <h2 className="text-sm font-medium">Pin estate on map</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Set centre coordinates and geofence radius. Residents outside the circle appear in the
          pipeline with distance.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 md:grid-cols-4">
          <div>
            <Label>Estate</Label>
            <Select
              value={geocodeEstateId}
              onChange={(e) => {
                setGeocodeEstateId(e.target.value);
                const est = estates.find((x) => x.id === e.target.value);
                if (est) setGeocodeQuery([est.name, est.city].filter(Boolean).join(", "));
              }}
            >
              <option value="">Select…</option>
              {estates.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="sm:col-span-2">
            <Label>Address search</Label>
            <Input
              value={geocodeQuery}
              onChange={(e) => setGeocodeQuery(e.target.value)}
              placeholder="Estate name, street, Lagos…"
              className="mt-1"
            />
          </div>
          <div>
            <Label>Radius (m)</Label>
            <Input
              value={radiusM}
              onChange={(e) => setRadiusM(e.target.value)}
              type="number"
              className="mt-1"
            />
          </div>
        </div>
        <Button
          className="mt-4"
          onClick={geocodeEstate}
          disabled={updateGeofence.isPending || !geocodeEstateId}
        >
          <MapPin className="h-4 w-4" /> Save estate pin
        </Button>
      </AdminCard>

      <div className="mb-4 flex flex-wrap items-center gap-3 text-sm">
        <span className="text-muted-foreground">Active window:</span>
        {[5, 15, 30, 60].map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setActiveMinutes(m)}
            className={
              "rounded-full px-3 py-1 transition " +
              (activeMinutes === m
                ? "bg-gold-gradient text-primary-foreground"
                : "hairline text-muted-foreground")
            }
          >
            {m} min
          </button>
        ))}
        {data?.generated_at && (
          <span className="text-xs text-muted-foreground">
            Updated {new Date(data.generated_at).toLocaleTimeString()}
          </span>
        )}
      </div>

      <EstateGeoMap
        data={data}
        isLoading={isLoading}
        selectedEstateId={selectedEstateId}
        onSelectEstate={setSelectedEstateId}
        showOutsideOnly={showOutsideOnly}
        onShowOutsideOnlyChange={setShowOutsideOnly}
      />
    </AdminShell>
  );
}
