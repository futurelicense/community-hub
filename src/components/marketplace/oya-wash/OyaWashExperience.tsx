import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  CheckCircle,
  Plus,
  Minus,
  Star,
  Loader2,
  Wallet,
  CreditCard,
  Banknote,
  Download,
  Receipt,
  Share2,
  LocateFixed,
  Search,
  Package,
  Check,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell, Button } from "@/components/AppShell";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useAuth } from "@/contexts/AuthContext";
import { OYA_BUY_RATE_PER_KM, haversineKm, parseCoord, pointInPolygon } from "@/lib/oyadrop-api";
import {
  useCreateLaundryOrder,
  useGeofenceActive,
  useLaundryCashOnDelivery,
  useLaundryProviderServices,
  useLaundryProviders,
  useOyaDropWalletStats,
  useSyncOyaDropUser,
  isFixedOyaDropClerkUserId,
  getServiceTypeLabel,
  type LaundryServiceType,
  type OyaLaundryOrder,
  type OyaLaundryProvider,
  type OyaLaundryService,
} from "@/hooks/useOyaWash";
import { forwardGeocode, getCurrentPosition, reverseGeocodeClient } from "@/lib/location";

const DEFAULT_BASE_PRICE = 1000;

const badgeLabels: Record<string, string> = {
  Popular: "Popular",
  Express: "Express",
  Premium: "Premium",
};

type ServiceItem = OyaLaundryService & { quantity: number };
type PaymentMethod = "cash" | "wallet" | "paystack";

function formatNaira(amount: number) {
  return `₦${amount.toLocaleString("en-NG", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
}

function PickupAddressField({
  value,
  onChange,
  disabled,
}: {
  value: string;
  onChange: (address: string, coords?: { lat: number; lng: number }) => void;
  disabled?: boolean;
}) {
  const [locating, setLocating] = useState(false);
  const [geocoding, setGeocoding] = useState(false);

  const handleUseMyLocation = async () => {
    setLocating(true);
    try {
      const pos = await getCurrentPosition();
      const address = await reverseGeocodeClient(pos.latitude, pos.longitude);
      onChange(address, { lat: pos.latitude, lng: pos.longitude });
      toast.success("Location detected");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not get location");
    } finally {
      setLocating(false);
    }
  };

  const searchAddress = async () => {
    if (!value.trim()) return;
    setGeocoding(true);
    try {
      const hit = await forwardGeocode(value.trim());
      if (hit) {
        onChange(hit.label, { lat: hit.lat, lng: hit.lon });
        toast.success("Address found");
      } else {
        toast.error("Address not found");
      }
    } finally {
      setGeocoding(false);
    }
  };

  return (
    <div className="space-y-2">
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Enter pickup address"
        disabled={disabled}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            void searchAddress();
          }
        }}
      />
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          className="text-xs"
          disabled={disabled || locating}
          onClick={() => void handleUseMyLocation()}
        >
          {locating ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <LocateFixed className="h-3.5 w-3.5" />
          )}
          My location
        </Button>
        <Button
          type="button"
          variant="outline"
          className="text-xs"
          disabled={disabled || geocoding || !value.trim()}
          onClick={() => void searchAddress()}
        >
          {geocoding ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Search className="h-3.5 w-3.5" />
          )}
          Find address
        </Button>
      </div>
    </div>
  );
}

function getScheduledPickupIso(pickupDate: string, pickupTime: string): string | undefined {
  const base = new Date();
  if (pickupDate === "tomorrow") base.setDate(base.getDate() + 1);
  else if (pickupDate === "later") base.setDate(base.getDate() + 3);
  const hours = pickupTime === "morning" ? 10 : pickupTime === "afternoon" ? 14 : 18;
  base.setHours(hours, 0, 0, 0);
  return base.toISOString();
}

function getOrderStatusSteps(status: string | null | undefined, pickupTime: string) {
  const current = status || "ordered";
  const timeLabel =
    pickupTime === "morning"
      ? "8:00 AM – 12:00 PM"
      : pickupTime === "afternoon"
        ? "12:00 PM – 5:00 PM"
        : "5:00 PM – 8:00 PM";

  const steps = [
    { label: "Order confirmed", key: "ordered" },
    { label: "Pickup scheduled", key: "pickup" },
    { label: "Items collected", key: "picked_up" },
    { label: "In progress", key: "washing" },
    { label: "Ready for delivery", key: "delivery" },
    { label: "Delivered", key: "delivered" },
  ];

  const order = [
    "ordered",
    "pickup",
    "accepted",
    "picked_up",
    "sorting",
    "washing",
    "ironing",
    "packaging",
    "delivery",
    "delivered",
    "completed",
  ];
  const idx = Math.max(0, order.indexOf(current));

  return steps.map((step, i) => {
    const stepIdx = order.indexOf(step.key);
    let state: "completed" | "active" | "pending" = "pending";
    if (idx >= stepIdx && stepIdx >= 0) state = idx === stepIdx ? "active" : "completed";
    if (["delivered", "completed"].includes(current) && i === steps.length - 1) state = "completed";
    if (current === "cancelled") state = "pending";
    return {
      ...step,
      state,
      time:
        i === 1
          ? timeLabel
          : state === "completed"
            ? "Done"
            : state === "active"
              ? "In progress"
              : "Pending",
    };
  });
}

export function OyaWashExperience() {
  const { user, profile } = useAuth();
  const syncUser = useSyncOyaDropUser();
  const { data: providers = [], isLoading: loadingProviders } = useLaundryProviders();
  const { data: cashOnDeliveryEnabled = false } = useLaundryCashOnDelivery();
  const { data: walletBalance = 0 } = useOyaDropWalletStats();
  const { data: geofences = [] } = useGeofenceActive();
  const createOrder = useCreateLaundryOrder();

  const [selectedProvider, setSelectedProvider] = useState<OyaLaundryProvider | null>(null);
  const { data: services = [], isLoading: loadingServices } = useLaundryProviderServices(
    selectedProvider?.id ?? null,
  );

  const [selectedCategory, setSelectedCategory] = useState<LaundryServiceType | null>(null);
  const [cart, setCart] = useState<ServiceItem[]>([]);
  const [servicesOpen, setServicesOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [successOpen, setSuccessOpen] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<OyaLaundryOrder | null>(null);

  const [pickupAddress, setPickupAddress] = useState("");
  const [pickupCoords, setPickupCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [pickupDate, setPickupDate] = useState("today");
  const [pickupTime, setPickupTime] = useState("morning");
  const [specialInstructions, setSpecialInstructions] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("wallet");
  const [placing, setPlacing] = useState(false);

  useEffect(() => {
    if (!cashOnDeliveryEnabled && paymentMethod === "cash") setPaymentMethod("wallet");
  }, [cashOnDeliveryEnabled, paymentMethod]);

  const availableCategories = useMemo(() => {
    return Array.from(new Set(services.map((s) => s.serviceType))) as LaundryServiceType[];
  }, [services]);

  useEffect(() => {
    if (!availableCategories.length) {
      setSelectedCategory(null);
      return;
    }
    if (!selectedCategory || !availableCategories.includes(selectedCategory)) {
      setSelectedCategory(availableCategories[0]);
      setCart([]);
    }
  }, [availableCategories, selectedCategory]);

  const categoryServices = useMemo(
    () => (selectedCategory ? services.filter((s) => s.serviceType === selectedCategory) : []),
    [services, selectedCategory],
  );

  const laundryCoords = useMemo(() => {
    const lat = parseCoord(selectedProvider?.latitude);
    const lng = parseCoord(selectedProvider?.longitude);
    return lat != null && lng != null ? { lat, lng } : null;
  }, [selectedProvider]);

  const distanceKm = useMemo(() => {
    if (!laundryCoords || !pickupCoords) return 0;
    return haversineKm(laundryCoords.lat, laundryCoords.lng, pickupCoords.lat, pickupCoords.lng);
  }, [laundryCoords, pickupCoords]);

  const geofenceState = useMemo(() => {
    if (!geofences.length)
      return { enabled: true, basePrice: DEFAULT_BASE_PRICE, reason: null as string | null };
    if (!pickupCoords) {
      return {
        enabled: false,
        basePrice: DEFAULT_BASE_PRICE,
        reason: "Set pickup location to check delivery availability.",
      };
    }
    const match = geofences.find((g) => pointInPolygon(pickupCoords, g.ranges));
    if (!match)
      return {
        enabled: false,
        basePrice: DEFAULT_BASE_PRICE,
        reason: "Pickup is unavailable for this location.",
      };
    const base = Number(match.basePrice);
    if (!Number.isFinite(base) || base <= 0) {
      return {
        enabled: false,
        basePrice: DEFAULT_BASE_PRICE,
        reason: "No delivery base price configured for this area.",
      };
    }
    return { enabled: true, basePrice: base, reason: null };
  }, [geofences, pickupCoords]);

  const deliveryFee = useMemo(() => {
    const base = geofenceState.basePrice;
    if (!distanceKm || distanceKm <= 0) return base;
    return base + distanceKm * OYA_BUY_RATE_PER_KM;
  }, [geofenceState.basePrice, distanceKm]);

  const itemsSubtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  const finalTotal = itemsSubtotal + deliveryFee;

  const providersWithDistance = useMemo(() => {
    if (!pickupCoords) return providers.map((p) => ({ ...p, distance: null as number | null }));
    return providers
      .map((p) => {
        const lat = parseCoord(p.latitude);
        const lng = parseCoord(p.longitude);
        if (lat == null || lng == null) return { ...p, distance: null };
        return { ...p, distance: haversineKm(pickupCoords.lat, pickupCoords.lng, lat, lng) };
      })
      .sort((a, b) => {
        if (a.distance == null && b.distance == null) return 0;
        if (a.distance == null) return 1;
        if (b.distance == null) return -1;
        return a.distance - b.distance;
      });
  }, [providers, pickupCoords]);

  const openProvider = (provider: OyaLaundryProvider) => {
    setSelectedProvider(provider);
    setSelectedCategory(null);
    setCart([]);
    setServicesOpen(true);
  };

  const addService = (service: OyaLaundryService) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.id === service.id);
      if (existing) {
        return prev.map((i) => (i.id === service.id ? { ...i, quantity: i.quantity + 1 } : i));
      }
      return [...prev, { ...service, quantity: 1 }];
    });
  };

  const updateQty = (id: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => (item.id === id ? { ...item, quantity: item.quantity + delta } : item))
        .filter((item) => item.quantity > 0),
    );
  };

  const resetFlow = () => {
    setSelectedProvider(null);
    setCart([]);
    setSelectedCategory(null);
    setPickupAddress("");
    setPickupCoords(null);
    setSpecialInstructions("");
    setServicesOpen(false);
    setCheckoutOpen(false);
    setReviewOpen(false);
    setPlacedOrder(null);
  };

  const handlePlaceOrder = async () => {
    if (!selectedProvider || !selectedCategory || cart.length === 0) {
      toast.error("Select a shop, category, and items");
      return;
    }
    if (!pickupAddress.trim()) {
      toast.error("Pickup address required");
      return;
    }
    if (!geofenceState.enabled) {
      toast.error("Pickup unavailable", { description: geofenceState.reason ?? undefined });
      return;
    }
    if (!selectedProvider.address) {
      toast.error("Laundry shop address missing");
      return;
    }
    if (paymentMethod === "wallet" && walletBalance < finalTotal) {
      toast.error("Insufficient wallet balance");
      return;
    }

    const customerName = profile?.full_name?.trim() || user?.email?.split("@")[0] || "Customer";
    const customerPhone = profile?.phone?.trim() ?? "";
    if (!customerPhone) {
      toast.error("Add your phone number in profile settings");
      return;
    }

    setPlacing(true);
    try {
      const result = await createOrder.mutateAsync({
        laundryId: selectedProvider.id,
        serviceType: selectedCategory,
        category: selectedCategory,
        customerName,
        customerEmail: user?.email ?? undefined,
        customerPhone,
        customerAddress: pickupAddress.trim(),
        customerLatitude: pickupCoords?.lat,
        customerLongitude: pickupCoords?.lng,
        dropOffAddress: selectedProvider.address,
        dropOffLatitude: parseCoord(selectedProvider.latitude) ?? undefined,
        dropOffLongitude: parseCoord(selectedProvider.longitude) ?? undefined,
        distance: distanceKm > 0 ? distanceKm : undefined,
        items: cart.map((item) => ({
          serviceId: item.serviceId,
          serviceType: item.serviceType,
          name: item.name,
          quantity: item.quantity,
          price: item.price,
          notes: item.description ?? undefined,
        })),
        itemsSubtotal,
        deliveryFee: Math.round(deliveryFee),
        totalAmount: Math.round(finalTotal),
        paymentMethod,
        specialInstructions: specialInstructions.trim() || undefined,
        scheduledPickupAt: getScheduledPickupIso(pickupDate, pickupTime),
      });

      if (result.authorization_url) {
        window.location.href = result.authorization_url;
        return;
      }

      setPlacedOrder(result.order);
      setReviewOpen(false);
      setCheckoutOpen(false);
      setServicesOpen(false);
      setSuccessOpen(true);
      toast.success(
        result.order.paid || result.order.paymentStatus === "completed"
          ? "Order placed and paid"
          : "Order placed successfully",
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not place order");
    } finally {
      setPlacing(false);
    }
  };

  if (!user && !isFixedOyaDropClerkUserId()) {
    return (
      <AppShell title="Oya Wash" subtitle="Laundry pickup & delivery">
        <div className="rounded-2xl hairline bg-card p-8 text-center">
          <p className="text-muted-foreground">Sign in to book laundry pickup.</p>
          <Link to="/login" className="mt-4 inline-block">
            <Button>Sign in</Button>
          </Link>
        </div>
      </AppShell>
    );
  }

  const guestReady = isFixedOyaDropClerkUserId() || syncUser.isSuccess;

  return (
    <AppShell title="Oya Wash" subtitle="We pick up, clean & deliver">
      <div className="mb-6 flex items-center gap-3">
        <Link
          to="/app/artisans"
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl hairline hover:bg-muted"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <p className="text-xs text-muted-foreground">Powered by OyaDrop</p>
          <p className="text-sm font-medium">Laundry service</p>
        </div>
      </div>

      {!guestReady && syncUser.isLoading && (
        <p className="mb-4 text-xs text-muted-foreground">Preparing your account…</p>
      )}

      <section className="mb-6">
        <h2 className="font-display text-lg">Choose a laundry shop</h2>
        <p className="text-sm text-muted-foreground">Select a provider to browse services</p>
      </section>

      <div className="mb-6 rounded-xl border border-sky-500/20 bg-sky-500/5 p-4">
        <label className="mb-2 block text-sm font-semibold">Your pickup location (optional)</label>
        <p className="mb-2 text-xs text-muted-foreground">
          Set this to sort shops by distance and calculate delivery fee early.
        </p>
        <PickupAddressField
          value={pickupAddress}
          onChange={(address, coords) => {
            setPickupAddress(address);
            setPickupCoords(coords ?? null);
          }}
        />
      </div>

      <div className="space-y-3 pb-24">
        {loadingProviders ? (
          Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-2xl" />
          ))
        ) : providersWithDistance.length === 0 ? (
          <p className="py-12 text-center text-muted-foreground">No laundry shops available</p>
        ) : (
          providersWithDistance.map((provider) => (
            <button
              key={provider.id}
              type="button"
              onClick={() => openProvider(provider)}
              className="flex w-full gap-4 rounded-2xl p-4 text-left transition-all hairline bg-card hover:bg-muted/30"
            >
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-muted">
                {provider.logo ? (
                  <img src={provider.logo} alt="" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center text-2xl">🧺</div>
                )}
                {provider.isVerified && (
                  <CheckCircle className="absolute right-1 top-1 h-4 w-4 text-sky-500" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-semibold">{provider.name}</h3>
                  {provider.distance != null && (
                    <span className="shrink-0 text-xs font-semibold text-sky-500">
                      {provider.distance.toFixed(1)} km
                    </span>
                  )}
                </div>
                <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                  <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                  {Number(provider.rating).toFixed(1)} ({provider.reviewCount})
                  {provider.city && <span>• {provider.city}</span>}
                </div>
                {provider.description && (
                  <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">
                    {provider.description}
                  </p>
                )}
              </div>
            </button>
          ))
        )}
      </div>

      {/* Services */}
      <Sheet
        open={servicesOpen && !checkoutOpen && !reviewOpen && !successOpen}
        onOpenChange={(open) => {
          if (!open) {
            setServicesOpen(false);
            setSelectedProvider(null);
            setCart([]);
          }
        }}
      >
        <SheetContent side="bottom" className="max-h-[90vh] rounded-t-3xl">
          {selectedProvider && (
            <>
              <SheetHeader>
                <SheetTitle>{selectedProvider.name}</SheetTitle>
                <p className="text-sm text-muted-foreground">Pick a category and add items</p>
              </SheetHeader>

              <div className="mt-4 max-h-[55vh] overflow-y-auto">
                {loadingServices ? (
                  <Skeleton className="h-32 w-full" />
                ) : services.length === 0 ? (
                  <p className="py-8 text-center text-muted-foreground">
                    No services configured yet
                  </p>
                ) : (
                  <>
                    <div className="mb-4 flex flex-wrap gap-2">
                      {availableCategories.map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => {
                            setSelectedCategory(cat);
                            setCart([]);
                          }}
                          className={
                            "rounded-xl px-3 py-2 text-xs font-semibold hairline " +
                            (selectedCategory === cat
                              ? "border-sky-500/50 bg-sky-500/10 text-sky-600"
                              : "bg-card")
                          }
                        >
                          {getServiceTypeLabel(cat)}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      {categoryServices.map((service) => {
                        const inCart = cart.find((c) => c.id === service.id);
                        return (
                          <button
                            key={service.id}
                            type="button"
                            onClick={() => addService(service)}
                            className={
                              "rounded-2xl p-3 text-left hairline transition-colors " +
                              (inCart
                                ? "border-sky-500/50 bg-sky-500/10"
                                : "bg-card hover:bg-muted/40")
                            }
                          >
                            {service.badge && badgeLabels[service.badge] && (
                              <span className="mb-1 inline-block rounded-lg bg-amber-500/10 px-2 py-0.5 text-xs font-bold text-amber-600">
                                {badgeLabels[service.badge]}
                              </span>
                            )}
                            <p className="text-sm font-semibold">{service.name}</p>
                            {service.description && (
                              <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                                {service.description}
                              </p>
                            )}
                            <p className="mt-2 font-bold text-primary">
                              {formatNaira(service.price)}
                            </p>
                            {service.unit && (
                              <p className="text-xs text-muted-foreground">{service.unit}</p>
                            )}
                            {inCart && (
                              <div
                                className="mt-2 flex items-center justify-end gap-2"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <button
                                  aria-label="Decrease quantity"
                                  type="button"
                                  className="rounded-lg p-1 hairline"
                                  onClick={() => updateQty(service.id, -1)}
                                >
                                  <Minus className="h-3 w-3" />
                                </button>
                                <span className="text-sm font-bold">{inCart.quantity}</span>
                                <button
                                  aria-label="Increase quantity"
                                  type="button"
                                  className="rounded-lg p-1 hairline"
                                  onClick={() => updateQty(service.id, 1)}
                                >
                                  <Plus className="h-3 w-3" />
                                </button>
                              </div>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {cart.length > 0 && (
                      <div className="mt-4 rounded-xl border border-sky-500/20 bg-sky-500/5 p-4">
                        <p className="mb-2 text-sm font-semibold text-sky-600">
                          Cart ({cart.length})
                        </p>
                        {cart.map((item) => (
                          <div key={item.id} className="flex justify-between text-sm">
                            <span>
                              {item.name} ×{item.quantity}
                            </span>
                            <span>{formatNaira(item.price * item.quantity)}</span>
                          </div>
                        ))}
                        <div className="mt-2 flex justify-between border-t border-sky-500/20 pt-2 font-bold">
                          <span>Subtotal</span>
                          <span className="text-primary">{formatNaira(itemsSubtotal)}</span>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>

              {cart.length > 0 && (
                <Button
                  className="mt-4 w-full"
                  onClick={() => {
                    setServicesOpen(false);
                    setCheckoutOpen(true);
                  }}
                >
                  Continue to checkout
                </Button>
              )}
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* Checkout */}
      <Sheet open={checkoutOpen} onOpenChange={setCheckoutOpen}>
        <SheetContent side="bottom" className="max-h-[90vh] overflow-y-auto rounded-t-3xl">
          <SheetHeader>
            <SheetTitle>Schedule pickup</SheetTitle>
          </SheetHeader>

          <div className="mt-4 space-y-6">
            {selectedProvider && (
              <div className="rounded-xl border border-sky-500/20 bg-sky-500/5 p-3 text-sm">
                <p className="font-semibold">{selectedProvider.name}</p>
                <p className="text-muted-foreground">{selectedProvider.address}</p>
              </div>
            )}

            <div>
              <label className="mb-2 block text-sm font-semibold">Pickup address *</label>
              <PickupAddressField
                value={pickupAddress}
                disabled={placing}
                onChange={(address, coords) => {
                  setPickupAddress(address);
                  setPickupCoords(coords ?? null);
                }}
              />
            </div>

            {laundryCoords && pickupCoords && (
              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-lg border border-sky-500/20 bg-sky-500/5 p-2 text-center">
                  <MapPin className="mx-auto h-4 w-4 text-sky-500" />
                  <p className="text-xs text-muted-foreground">Distance</p>
                  <p className="text-sm font-semibold">{distanceKm.toFixed(1)} km</p>
                </div>
                <div className="rounded-lg border border-sky-500/20 bg-sky-500/5 p-2 text-center">
                  <Clock className="mx-auto h-4 w-4 text-sky-500" />
                  <p className="text-xs text-muted-foreground">Est. time</p>
                  <p className="text-sm font-semibold">{Math.ceil(distanceKm * 2)} min</p>
                </div>
                <div className="rounded-lg border border-sky-500/20 bg-sky-500/5 p-2 text-center">
                  <Receipt className="mx-auto h-4 w-4 text-sky-500" />
                  <p className="text-xs text-muted-foreground">Delivery</p>
                  <p className="text-sm font-bold text-primary">{formatNaira(deliveryFee)}</p>
                </div>
              </div>
            )}

            <div>
              <p className="mb-2 text-sm font-semibold">Pickup date</p>
              <div className="grid grid-cols-3 gap-2">
                {["today", "tomorrow", "later"].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setPickupDate(d)}
                    className={
                      "rounded-xl p-3 text-sm font-semibold capitalize hairline " +
                      (pickupDate === d ? "border-sky-500/50 bg-sky-500/10" : "bg-card")
                    }
                  >
                    <Calendar className="mx-auto mb-1 h-4 w-4" />
                    {d}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-2 text-sm font-semibold">Pickup time</p>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { v: "morning", l: "Morning" },
                  { v: "afternoon", l: "Afternoon" },
                  { v: "evening", l: "Evening" },
                ].map((t) => (
                  <button
                    key={t.v}
                    type="button"
                    onClick={() => setPickupTime(t.v)}
                    className={
                      "rounded-xl p-3 text-sm font-semibold hairline " +
                      (pickupTime === t.v ? "border-sky-500/50 bg-sky-500/10" : "bg-card")
                    }
                  >
                    <Clock className="mx-auto mb-1 h-4 w-4" />
                    {t.l}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Special instructions (optional)
              </label>
              <textarea
                value={specialInstructions}
                onChange={(e) => setSpecialInstructions(e.target.value)}
                rows={3}
                className="w-full resize-none rounded-xl border border-border bg-background px-4 py-3 text-sm"
                placeholder="Handle with care, separate whites…"
              />
            </div>

            <div>
              <p className="mb-2 text-sm font-semibold">Payment method</p>
              <div className="space-y-2">
                {cashOnDeliveryEnabled && (
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("cash")}
                    className={
                      "flex w-full items-center gap-3 rounded-xl p-4 hairline " +
                      (paymentMethod === "cash" ? "border-amber-500/50 bg-amber-500/10" : "bg-card")
                    }
                  >
                    <Banknote className="h-5 w-5 text-amber-500" />
                    <span className="font-semibold">Cash on pickup</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setPaymentMethod("wallet")}
                  className={
                    "flex w-full items-center gap-3 rounded-xl p-4 hairline " +
                    (paymentMethod === "wallet" ? "border-primary/50 bg-primary/10" : "bg-card")
                  }
                >
                  <Wallet className="h-5 w-5 text-primary" />
                  <div className="flex-1 text-left">
                    <p className="font-semibold">OyaDrop wallet</p>
                    <p className="text-xs text-muted-foreground">
                      Balance: {formatNaira(walletBalance)}
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod("paystack")}
                  className={
                    "flex w-full items-center gap-3 rounded-xl p-4 hairline " +
                    (paymentMethod === "paystack" ? "border-blue-500/50 bg-blue-500/10" : "bg-card")
                  }
                >
                  <CreditCard className="h-5 w-5 text-blue-500" />
                  <span className="font-semibold">Paystack</span>
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-sky-500/20 bg-sky-500/5 p-4 text-sm">
              <div className="flex justify-between">
                <span>Services ({totalItems})</span>
                <span>{formatNaira(itemsSubtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>Pickup & delivery</span>
                <span>{formatNaira(deliveryFee)}</span>
              </div>
              <div className="mt-2 flex justify-between border-t border-sky-500/20 pt-2 font-bold">
                <span>Total</span>
                <span className="text-primary">{formatNaira(finalTotal)}</span>
              </div>
            </div>

            {!geofenceState.enabled && geofenceState.reason && (
              <p className="text-xs text-destructive">{geofenceState.reason}</p>
            )}

            <Button
              className="w-full"
              disabled={
                !pickupAddress.trim() ||
                !geofenceState.enabled ||
                (paymentMethod === "wallet" && walletBalance < finalTotal)
              }
              onClick={() => {
                setCheckoutOpen(false);
                setReviewOpen(true);
              }}
            >
              Review order
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      {/* Review */}
      <Sheet open={reviewOpen} onOpenChange={setReviewOpen}>
        <SheetContent side="bottom" className="max-h-[85vh] overflow-y-auto rounded-t-3xl">
          <SheetHeader>
            <SheetTitle>Review your order</SheetTitle>
          </SheetHeader>
          <div className="mt-4 space-y-4">
            {cart.map((item) => (
              <div key={item.id} className="flex justify-between text-sm">
                <span>
                  {item.name} ×{item.quantity}
                </span>
                <span>{formatNaira(item.price * item.quantity)}</span>
              </div>
            ))}
            <div className="rounded-xl bg-muted/40 p-3 text-sm">
              <p className="font-semibold">Pickup</p>
              <p className="text-muted-foreground">{pickupAddress}</p>
              <p className="mt-1 capitalize text-muted-foreground">
                {pickupDate} · {pickupTime}
              </p>
            </div>
            <div className="flex justify-between text-lg font-bold">
              <span>Total</span>
              <span className="text-primary">{formatNaira(finalTotal)}</span>
            </div>
            <Button className="w-full" disabled={placing} onClick={() => void handlePlaceOrder()}>
              {placing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Placing order…
                </>
              ) : (
                "Place order"
              )}
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      {/* Success */}
      <Sheet
        open={successOpen}
        onOpenChange={(open) => {
          if (!open) {
            setSuccessOpen(false);
            resetFlow();
          }
        }}
      >
        <SheetContent side="bottom" className="max-h-[90vh] overflow-y-auto rounded-t-3xl">
          <div className="py-4 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-sky-500">
              <CheckCircle className="h-10 w-10 text-white" />
            </div>
            <h2 className="font-display text-2xl">Order confirmed!</h2>
            {placedOrder && (
              <p className="mt-1 text-sm text-muted-foreground">{placedOrder.orderId}</p>
            )}
          </div>

          {placedOrder && (
            <>
              <div className="rounded-xl border border-sky-500/20 bg-sky-500/5 p-4 text-sm">
                {placedOrder.orderOtp && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">OTP</span>
                    <span className="font-bold">{placedOrder.orderOtp}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total</span>
                  <span className="font-bold text-primary">
                    {formatNaira(placedOrder.totalAmount)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Payment</span>
                  <span className="capitalize">{paymentMethod}</span>
                </div>
              </div>

              <div className="mt-4 rounded-xl hairline p-4">
                <p className="mb-3 text-sm font-semibold">Order status</p>
                <ul className="space-y-3">
                  {getOrderStatusSteps(placedOrder.status, pickupTime).map((step) => (
                    <li key={step.label} className="flex items-start gap-3">
                      <div
                        className={
                          "mt-0.5 flex h-7 w-7 items-center justify-center rounded-full " +
                          (step.state === "completed"
                            ? "bg-green-500 text-white"
                            : step.state === "active"
                              ? "bg-sky-500 text-white"
                              : "bg-muted")
                        }
                      >
                        {step.state === "completed" ? (
                          <Check className="h-4 w-4" />
                        ) : (
                          <div className="h-2 w-2 rounded-full bg-white/80" />
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-medium">{step.label}</p>
                        <p className="text-xs text-muted-foreground">{step.time}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-4 flex gap-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={async () => {
                    const text = `Oya Wash order\nID: ${placedOrder.orderId}\nOTP: ${placedOrder.orderOtp ?? "—"}\nTotal: ${formatNaira(placedOrder.totalAmount)}`;
                    if (navigator.share) {
                      try {
                        await navigator.share({ title: "Laundry receipt", text });
                      } catch {
                        /* cancelled */
                      }
                    } else {
                      await navigator.clipboard.writeText(text);
                      toast.success("Copied");
                    }
                  }}
                >
                  <Share2 className="h-4 w-4" /> Share
                </Button>
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => {
                    const html = `<html><body><h1>Oya Wash Receipt</h1><p>Order: ${placedOrder.orderId}</p><p>Total: ${formatNaira(placedOrder.totalAmount)}</p></body></html>`;
                    const blob = new Blob([html], { type: "text/html" });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = `laundry-${placedOrder.orderId}.html`;
                    a.click();
                    URL.revokeObjectURL(url);
                  }}
                >
                  <Download className="h-4 w-4" /> Download
                </Button>
              </div>
            </>
          )}

          <Link to="/app/artisans" className="mt-4 block">
            <Button className="w-full">
              <Package className="h-4 w-4" /> Back to home services
            </Button>
          </Link>
        </SheetContent>
      </Sheet>
    </AppShell>
  );
}
