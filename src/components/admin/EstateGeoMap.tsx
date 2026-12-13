import { useEffect, useMemo, useRef, useState } from "react";
import type { GeomapEstateRow, GeomapResidentRow, GeomapSnapshot } from "@/hooks/useMemberLocation";
import { formatDistanceMeters } from "@/lib/geo";
import { timeAgo } from "@/lib/format";
import { Badge } from "@/components/AppShell";
import { Building2, MapPin, Radio, User } from "lucide-react";

type Props = {
  data: GeomapSnapshot | undefined;
  isLoading?: boolean;
  selectedEstateId?: string | null;
  onSelectEstate?: (id: string | null) => void;
  showOutsideOnly?: boolean;
  onShowOutsideOnlyChange?: (v: boolean) => void;
};

const LOCATIONIQ_KEY = import.meta.env.VITE_LOCATIONIQ_KEY ?? "";

export function EstateGeoMap({
  data,
  isLoading,
  selectedEstateId,
  onSelectEstate,
  showOutsideOnly = false,
  onShowOutsideOnlyChange,
}: Props) {
  const mapRef = useRef<HTMLDivElement>(null);
  const leafletRef = useRef<import("leaflet").Map | null>(null);
  const layersRef = useRef<import("leaflet").LayerGroup | null>(null);
  const [mapReady, setMapReady] = useState(false);

  const estates = useMemo(() => data?.estates ?? [], [data?.estates]);
  const allResidents = useMemo(() => data?.residents ?? [], [data?.residents]);

  const residents = useMemo(() => {
    let list = allResidents;
    if (selectedEstateId) list = list.filter((r) => r.estate_id === selectedEstateId);
    if (showOutsideOnly) list = list.filter((r) => r.outside_radius);
    return list;
  }, [allResidents, selectedEstateId, showOutsideOnly]);

  const outsidePipeline = useMemo(
    () =>
      [...allResidents]
        .filter((r) => r.outside_radius)
        .sort((a, b) => (b.distance_m ?? 0) - (a.distance_m ?? 0)),
    [allResidents],
  );

  const estatesWithCoords = estates.filter(
    (e) => e.center_latitude != null && e.center_longitude != null,
  );
  const estatesMissingCoords = estates.filter(
    (e) => e.center_latitude == null || e.center_longitude == null,
  );

  useEffect(() => {
    if (typeof window === "undefined" || !mapRef.current || leafletRef.current) return;

    let cancelled = false;

    void Promise.all([import("leaflet"), import("leaflet/dist/leaflet.css")]).then(([L]) => {
      if (cancelled || !mapRef.current) return;

      const tileUrl = LOCATIONIQ_KEY
        ? `https://tiles.locationiq.com/v3/streets/r/{z}/{x}/{y}.png?key=${LOCATIONIQ_KEY}`
        : "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";

      const map = L.map(mapRef.current, { zoomControl: true }).setView([6.5244, 3.3792], 11);

      L.tileLayer(tileUrl, {
        attribution: LOCATIONIQ_KEY ? "© LocationIQ © OpenStreetMap" : "© OpenStreetMap",
        maxZoom: 19,
      }).addTo(map);

      layersRef.current = L.layerGroup().addTo(map);
      leafletRef.current = map;
      setMapReady(true);
    });

    return () => {
      cancelled = true;
      leafletRef.current?.remove();
      leafletRef.current = null;
      layersRef.current = null;
      setMapReady(false);
    };
  }, []);

  useEffect(() => {
    if (!mapReady || !leafletRef.current || !layersRef.current) return;

    void import("leaflet").then((L) => {
      const map = leafletRef.current!;
      const group = layersRef.current!;
      group.clearLayers();

      const bounds: import("leaflet").LatLngExpression[] = [];

      for (const estate of estatesWithCoords) {
        const lat = estate.center_latitude!;
        const lng = estate.center_longitude!;
        bounds.push([lat, lng]);

        const isSelected = !selectedEstateId || selectedEstateId === estate.id;
        const estateMarker = L.circleMarker([lat, lng], {
          radius: isSelected ? 10 : 7,
          color: "#c9a227",
          fillColor: "#c9a227",
          fillOpacity: isSelected ? 0.95 : 0.7,
          weight: 2,
        });
        estateMarker.bindPopup(
          `<strong>${estate.name}</strong><br/>${estate.city ?? ""}<br/>${estate.active_resident_count}/${estate.resident_count} active residents<br/>Radius: ${estate.geofence_radius_m}m`,
        );
        estateMarker.on("click", () => onSelectEstate?.(estate.id));
        estateMarker.addTo(group);

        L.circle([lat, lng], {
          radius: estate.geofence_radius_m,
          color: "#c9a227",
          fillColor: "#c9a227",
          fillOpacity: 0.08,
          weight: 1,
          dashArray: "4 6",
        }).addTo(group);
      }

      for (const resident of residents) {
        if (resident.latitude == null || resident.longitude == null) continue;
        bounds.push([resident.latitude, resident.longitude]);

        const outside = resident.outside_radius;
        const color = outside ? "#ef4444" : "#22c55e";

        const marker = L.circleMarker([resident.latitude, resident.longitude], {
          radius: 8,
          color,
          fillColor: color,
          fillOpacity: 0.9,
          weight: 2,
        });
        const dist = formatDistanceMeters(resident.distance_m);
        marker.bindPopup(
          `<strong>${resident.full_name ?? "Resident"}</strong> · Unit ${resident.unit_label ?? "—"}<br/>${resident.estate_name}<br/>${outside ? `<span style="color:#ef4444">Outside estate · ${dist} from gate</span>` : `Inside estate · ${dist} from center`}<br/><small>Updated ${new Date(resident.recorded_at).toLocaleTimeString()}</small>`,
        );
        marker.addTo(group);

        if (outside && resident.distance_m != null) {
          const estate = estates.find((e) => e.id === resident.estate_id);
          if (estate?.center_latitude != null && estate.center_longitude != null) {
            L.polyline(
              [
                [estate.center_latitude, estate.center_longitude],
                [resident.latitude, resident.longitude],
              ],
              { color: "#ef4444", weight: 2, dashArray: "6 8", opacity: 0.75 },
            ).addTo(group);
          }
        }
      }

      if (bounds.length > 0) {
        map.fitBounds(bounds as import("leaflet").LatLngBoundsExpression, {
          padding: [40, 40],
          maxZoom: 16,
        });
      }
    });
  }, [mapReady, estatesWithCoords, residents, estates, selectedEstateId, onSelectEstate]);

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card hairline">
        <div ref={mapRef} className="h-[min(70vh,640px)] w-full bg-muted" />
        {isLoading && (
          <div className="absolute inset-0 grid place-items-center bg-background/50 text-sm text-muted-foreground">
            Loading map…
          </div>
        )}
        <div className="absolute left-3 top-3 flex flex-wrap gap-2">
          <Badge tone="gold">
            <Building2 className="mr-1 h-3 w-3" />
            {estatesWithCoords.length} mapped
          </Badge>
          <Badge tone="success">
            <Radio className="mr-1 h-3 w-3" />
            {allResidents.length} active
          </Badge>
          {outsidePipeline.length > 0 && (
            <Badge tone="danger">
              <MapPin className="mr-1 h-3 w-3" />
              {outsidePipeline.length} outside radius
            </Badge>
          )}
        </div>
      </div>

      <div className="flex max-h-[min(70vh,640px)] flex-col gap-4 overflow-hidden">
        {onShowOutsideOnlyChange && (
          <label className="flex cursor-pointer items-center gap-2 rounded-xl bg-card px-4 py-3 text-sm hairline">
            <input
              type="checkbox"
              checked={showOutsideOnly}
              onChange={(e) => onShowOutsideOnlyChange(e.target.checked)}
            />
            Show only residents outside estate radius
          </label>
        )}

        {estatesMissingCoords.length > 0 && (
          <div className="rounded-xl border border-gold/30 bg-gold/5 p-3 text-xs text-muted-foreground">
            <strong className="text-foreground">{estatesMissingCoords.length} estate(s)</strong>{" "}
            need map coordinates before geofence lines appear.
          </div>
        )}

        <div className="min-h-0 flex-1 overflow-y-auto rounded-2xl border border-border bg-card hairline">
          <div className="sticky top-0 border-b border-border bg-card/95 px-4 py-3 backdrop-blur">
            <h3 className="text-sm font-medium">Outside-radius pipeline</h3>
            <p className="text-xs text-muted-foreground">Sorted by distance from estate center</p>
          </div>
          <ul className="divide-y divide-border">
            {outsidePipeline.length === 0 ? (
              <li className="px-4 py-6 text-center text-sm text-muted-foreground">
                No active residents outside estate boundaries.
              </li>
            ) : (
              outsidePipeline.map((r) => <ResidentPipelineRow key={r.member_id} resident={r} />)
            )}
          </ul>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto rounded-2xl border border-border bg-card hairline">
          <div className="sticky top-0 border-b border-border bg-card/95 px-4 py-3 backdrop-blur">
            <h3 className="text-sm font-medium">Estates on platform</h3>
          </div>
          <ul className="divide-y divide-border">
            {estates.map((e) => (
              <EstateListRow
                key={e.id}
                estate={e}
                selected={selectedEstateId === e.id}
                onSelect={() => onSelectEstate?.(selectedEstateId === e.id ? null : e.id)}
              />
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function ResidentPipelineRow({ resident }: { resident: GeomapResidentRow }) {
  return (
    <li className="px-4 py-3">
      <div className="flex items-start gap-2">
        <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-destructive/10 text-destructive">
          <User className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-medium">{resident.full_name ?? "Resident"}</div>
          <div className="text-xs text-muted-foreground">
            {resident.estate_name} · Unit {resident.unit_label ?? "—"}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <Badge tone="danger">{formatDistanceMeters(resident.distance_m)} off-site</Badge>
            <span className="text-[10px] text-muted-foreground">
              {timeAgo(resident.recorded_at)}
            </span>
          </div>
        </div>
      </div>
    </li>
  );
}

function EstateListRow({
  estate,
  selected,
  onSelect,
}: {
  estate: GeomapEstateRow;
  selected: boolean;
  onSelect: () => void;
}) {
  const hasCoords = estate.center_latitude != null && estate.center_longitude != null;
  return (
    <li>
      <button
        type="button"
        onClick={onSelect}
        className={
          "flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-background/50 " +
          (selected ? "bg-primary/10" : "")
        }
      >
        <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-primary/15 text-gold">
          <Building2 className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-medium">{estate.name}</div>
          <div className="text-xs text-muted-foreground">
            {estate.city ?? "—"} · {estate.active_resident_count}/{estate.resident_count} live
          </div>
        </div>
        <Badge tone={hasCoords ? "success" : "muted"}>
          {hasCoords ? `${estate.geofence_radius_m}m` : "No pin"}
        </Badge>
      </button>
    </li>
  );
}
