const LOCATIONIQ_KEY = import.meta.env.VITE_LOCATIONIQ_KEY ?? "";

export type GeoPosition = {
  latitude: number;
  longitude: number;
  accuracy?: number;
};

export function getCurrentPosition(): Promise<GeoPosition> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Geolocation is not supported on this device."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        }),
      (err) => reject(new Error(err.message || "Could not get location")),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    );
  });
}

export async function reverseGeocodeClient(lat: number, lon: number): Promise<string> {
  if (!LOCATIONIQ_KEY) return `${lat.toFixed(5)}, ${lon.toFixed(5)}`;
  const url = new URL("https://us1.locationiq.com/v1/reverse");
  url.searchParams.set("key", LOCATIONIQ_KEY);
  url.searchParams.set("lat", String(lat));
  url.searchParams.set("lon", String(lon));
  url.searchParams.set("format", "json");
  const res = await fetch(url.toString());
  if (!res.ok) return `${lat.toFixed(5)}, ${lon.toFixed(5)}`;
  const data = (await res.json()) as { display_name?: string };
  return data.display_name?.trim() || `${lat.toFixed(5)}, ${lon.toFixed(5)}`;
}

export function openStreetMapUrl(lat: number, lon: number): string {
  return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=18/${lat}/${lon}`;
}

export async function forwardGeocode(
  query: string,
): Promise<{ lat: number; lon: number; label: string } | null> {
  const q = query.trim();
  if (!q) return null;
  if (!LOCATIONIQ_KEY) return null;

  const url = new URL("https://us1.locationiq.com/v1/search");
  url.searchParams.set("key", LOCATIONIQ_KEY);
  url.searchParams.set("q", q);
  url.searchParams.set("format", "json");
  url.searchParams.set("limit", "1");
  url.searchParams.set("countrycodes", "ng");

  const res = await fetch(url.toString());
  if (!res.ok) return null;
  const data = (await res.json()) as { lat?: string; lon?: string; display_name?: string }[];
  const hit = data[0];
  if (!hit?.lat || !hit?.lon) return null;
  return {
    lat: Number(hit.lat),
    lon: Number(hit.lon),
    label: hit.display_name?.trim() || q,
  };
}
