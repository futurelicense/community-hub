import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell, Card, Button, Input, Label } from "@/components/AppShell";
import { EstateGeoMap } from "@/components/admin/EstateGeoMap";
import { requireRole } from "@/lib/guards";
import { useAuth } from "@/contexts/AuthContext";
import { useManagerGeomap, useUpdateEstateGeofence } from "@/hooks/useMemberLocation";
import { forwardGeocode } from "@/lib/location";
import { ArrowLeft, MapPin, RefreshCw } from "lucide-react";

export const Route = createFileRoute("/app/manager/map")({
  beforeLoad: () => requireRole("manager"),
  component: ManagerEstateMap,
});

function ManagerEstateMap() {
  const { estate } = useAuth();
  const [showOutsideOnly, setShowOutsideOnly] = useState(false);
  const [geocodeQuery, setGeocodeQuery] = useState(
    [estate?.name, estate?.address, estate?.city].filter(Boolean).join(", "),
  );
  const [radiusM, setRadiusM] = useState("800");
  const [msg, setMsg] = useState<string | null>(null);

  const { data, isLoading, isError, error, refetch, isFetching } = useManagerGeomap(15);
  const updateGeofence = useUpdateEstateGeofence();

  const savePin = async () => {
    if (!geocodeQuery.trim()) return;
    setMsg(null);
    const hit = await forwardGeocode(geocodeQuery);
    if (!hit) {
      setMsg("Could not geocode address.");
      return;
    }
    await updateGeofence.mutateAsync({
      latitude: hit.lat,
      longitude: hit.lon,
      radiusM: Number(radiusM) || 500,
      asManager: true,
    });
    setMsg("Estate boundary updated.");
    void refetch();
  };

  return (
    <AppShell
      title="Live estate map"
      subtitle={`${estate?.name ?? "Estate"} · resident positions & off-site alerts`}
      actions={
        <Link to="/app/manager">
          <Button variant="outline">
            <ArrowLeft className="h-4 w-4" /> Overview
          </Button>
        </Link>
      }
    >
      {msg && <Card className="mb-4 !p-3 text-sm">{msg}</Card>}
      {isError && (
        <Card className="mb-4 !p-4 text-sm text-destructive">
          {(error as Error).message}. Run migrations{" "}
          <code className="text-gold">20250609120000_platform_geomap.sql</code> on Supabase, then
          refresh.
        </Card>
      )}

      <Card className="mb-4 !p-4">
        <h2 className="text-sm font-medium">Estate geofence</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <Label>Centre address</Label>
            <Input
              value={geocodeQuery}
              onChange={(e) => setGeocodeQuery(e.target.value)}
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
        <Button className="mt-3" onClick={savePin} disabled={updateGeofence.isPending}>
          <MapPin className="h-4 w-4" /> Update boundary
        </Button>
      </Card>

      <div className="mb-4 flex justify-end">
        <Button variant="outline" onClick={() => refetch()} disabled={isFetching}>
          <RefreshCw className={"h-4 w-4 " + (isFetching ? "animate-spin" : "")} /> Refresh
        </Button>
      </div>

      <EstateGeoMap
        data={data}
        isLoading={isLoading}
        showOutsideOnly={showOutsideOnly}
        onShowOutsideOnlyChange={setShowOutsideOnly}
      />
    </AppShell>
  );
}
