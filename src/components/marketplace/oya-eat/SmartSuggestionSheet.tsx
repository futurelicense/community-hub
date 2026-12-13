import { useState } from "react";
import { MapPin, Sparkles, Search, Loader2 } from "lucide-react";
import { Button } from "@/components/AppShell";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { forwardGeocode, getCurrentPosition, reverseGeocodeClient } from "@/lib/location";
import { useCreateOyaSmartSuggestion } from "@/hooks/useOyaEat";
import { toast } from "sonner";

type Props = {
  isOpen: boolean;
  onClose: () => void;
};

export function SmartSuggestionSheet({ isOpen, onClose }: Props) {
  const [address, setAddress] = useState("");
  const [coords, setCoords] = useState<{ lat: number; lng: number } | undefined>();
  const [locating, setLocating] = useState(false);
  const [geocoding, setGeocoding] = useState(false);
  const createSuggestion = useCreateOyaSmartSuggestion();

  const handleUseMyLocation = async () => {
    setLocating(true);
    try {
      const pos = await getCurrentPosition();
      const label = await reverseGeocodeClient(pos.latitude, pos.longitude);
      setAddress(label);
      setCoords({ lat: pos.latitude, lng: pos.longitude });
      toast.success("Location detected");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not get location");
    } finally {
      setLocating(false);
    }
  };

  const searchAddress = async () => {
    if (!address.trim()) return;
    setGeocoding(true);
    try {
      const hit = await forwardGeocode(address.trim());
      if (hit) {
        setAddress(hit.label);
        setCoords({ lat: hit.lat, lng: hit.lon });
        toast.success("Address found");
      } else {
        toast.error("Address not found — try a more specific search");
      }
    } finally {
      setGeocoding(false);
    }
  };

  const handleSave = async () => {
    if (!address.trim()) return;
    await createSuggestion.mutateAsync({
      address: address.trim(),
      latitude: coords?.lat,
      longitude: coords?.lng,
      country: "Nigeria",
    });
    onClose();
  };

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="bottom" className="max-h-[85vh] rounded-t-3xl">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-gold" />
            Delivery location
          </SheetTitle>
          <SheetDescription>
            Save your address for nearby picks and accurate delivery estimates.
          </SheetDescription>
        </SheetHeader>

        <div className="mt-4 space-y-3">
          <Input
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Enter your address"
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                void searchAddress();
              }
            }}
          />
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              className="text-xs"
              onClick={() => void handleUseMyLocation()}
              disabled={locating}
            >
              {locating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <MapPin className="h-3.5 w-3.5" />
              )}
              My location
            </Button>
            <Button
              variant="outline"
              className="text-xs"
              onClick={() => void searchAddress()}
              disabled={geocoding || !address.trim()}
            >
              {geocoding ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Search className="h-3.5 w-3.5" />
              )}
              Find address
            </Button>
          </div>
          <Button
            className="w-full"
            onClick={() => void handleSave()}
            disabled={!address.trim() || createSuggestion.isPending}
          >
            {createSuggestion.isPending ? "Saving…" : "Save location"}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
