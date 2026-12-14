import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  Search,
  Star,
  MapPin,
  Clock,
  Award,
  Heart,
  Calendar,
  CheckCircle,
  Loader2,
  Wallet,
  CreditCard,
  Banknote,
  Download,
  Share2,
  Phone,
  LocateFixed,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell, Button } from "@/components/AppShell";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useAuth } from "@/contexts/AuthContext";
import {
  useAddToBeautyWishlist,
  useBeautyBusinesses,
  useBeautyCashOnDelivery,
  useBeautyWishlist,
  useBookBeautyAppointment,
  useOyaDropWalletStats,
  useRemoveFromBeautyWishlist,
  useSyncOyaDropUser,
  isFixedOyaDropClerkUserId,
  getServiceAmountByType,
  type OyaBeautyAppointment,
  type OyaBeautyBusiness,
  type OyaBeautyService,
} from "@/hooks/useOyaGlow";
import { forwardGeocode, getCurrentPosition, reverseGeocodeClient } from "@/lib/location";

function formatNaira(amount: number) {
  return `₦${amount.toLocaleString("en-NG", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
}

type PaymentMethod = "cash" | "wallet" | "paystack";
type ServiceType = "walk-in" | "home-service";

function ServiceAddressField({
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
        toast.error("Address not found — try a more specific search");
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
        placeholder="Enter service location address"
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

function getAppointmentDate(selected: string): string {
  const today = new Date();
  if (selected === "today") return today.toISOString().split("T")[0];
  if (selected === "tomorrow") {
    const d = new Date(today);
    d.setDate(d.getDate() + 1);
    return d.toISOString().split("T")[0];
  }
  const later = new Date(today);
  later.setDate(later.getDate() + 3);
  return later.toISOString().split("T")[0];
}

function getAppointmentTime(selected: string): string {
  const map: Record<string, string> = {
    morning: "10:00 AM",
    afternoon: "2:00 PM",
    evening: "6:00 PM",
  };
  return map[selected] ?? "10:00 AM";
}

function getPriceRange(services: OyaBeautyService[], serviceType: ServiceType) {
  if (!services.length) return "₦";
  const avg =
    services.reduce((sum, s) => sum + getServiceAmountByType(s, serviceType), 0) / services.length;
  if (avg < 5000) return "₦";
  if (avg < 10000) return "₦₦";
  return "₦₦₦";
}

export function OyaGlowExperience() {
  const { user, profile } = useAuth();
  const syncUser = useSyncOyaDropUser();

  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const { data: businesses = [], isLoading: loadingBusinesses } =
    useBeautyBusinesses(debouncedSearch);
  const { data: wishlist = [] } = useBeautyWishlist();
  const { data: cashOnDeliveryEnabled = false } = useBeautyCashOnDelivery();
  const { data: walletBalance = 0 } = useOyaDropWalletStats();

  const addWishlist = useAddToBeautyWishlist();
  const removeWishlist = useRemoveFromBeautyWishlist();
  const bookAppointment = useBookBeautyAppointment();

  const [selectedProvider, setSelectedProvider] = useState<OyaBeautyBusiness | null>(null);
  const [selectedServices, setSelectedServices] = useState<OyaBeautyService[]>([]);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [successOpen, setSuccessOpen] = useState(false);
  const [bookedAppointment, setBookedAppointment] = useState<OyaBeautyAppointment | null>(null);
  const [bookedProviderPhone, setBookedProviderPhone] = useState<string | null>(null);

  const [serviceType, setServiceType] = useState<ServiceType>("home-service");
  const [selectedDate, setSelectedDate] = useState("today");
  const [selectedTime, setSelectedTime] = useState("morning");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [customerCoords, setCustomerCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [bookingNotes, setBookingNotes] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("wallet");
  const [placing, setPlacing] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchQuery), 300);
    return () => clearTimeout(t);
  }, [searchQuery]);

  useEffect(() => {
    if (!cashOnDeliveryEnabled && paymentMethod === "cash") {
      setPaymentMethod("wallet");
    }
  }, [cashOnDeliveryEnabled, paymentMethod]);

  useEffect(() => {
    if (profile?.full_name) setCustomerName(profile.full_name);
    else if (user?.email) setCustomerName(user.email.split("@")[0]);
    if (profile?.phone) setCustomerPhone(profile.phone);
  }, [profile, user]);

  const wishlistIds = useMemo(() => new Set(wishlist.map((w) => w.beautyId)), [wishlist]);

  const filteredBusinesses = useMemo(() => {
    const q = searchQuery.toLowerCase();
    if (!q) return businesses;
    return businesses.filter(
      (b) =>
        b.name.toLowerCase().includes(q) ||
        b.businessName.toLowerCase().includes(q) ||
        (b.description?.toLowerCase().includes(q) ?? false) ||
        b.services.some((s) => s.name.toLowerCase().includes(q)),
    );
  }, [businesses, searchQuery]);

  const totalPrice = selectedServices.reduce(
    (sum, s) => sum + getServiceAmountByType(s, serviceType),
    0,
  );

  const totalDuration = selectedServices.reduce((sum, service) => {
    const match = (service.duration ?? "1 hour").match(/(\d+)/);
    return sum + (match ? parseInt(match[1], 10) : 1);
  }, 0);

  const toggleService = (service: OyaBeautyService) => {
    setSelectedServices((prev) =>
      prev.some((s) => s.id === service.id)
        ? prev.filter((s) => s.id !== service.id)
        : [...prev, service],
    );
  };

  const toggleWishlist = (e: React.MouseEvent, beautyId: number) => {
    e.stopPropagation();
    if (wishlistIds.has(beautyId)) removeWishlist.mutate(beautyId);
    else addWishlist.mutate(beautyId);
  };

  const resetBookingState = () => {
    setSelectedProvider(null);
    setSelectedServices([]);
    setBookingOpen(false);
    setSelectedDate("today");
    setSelectedTime("morning");
    setBookingNotes("");
    setCustomerAddress("");
    setCustomerCoords(null);
    setServiceType("home-service");
  };

  const handleBook = async () => {
    if (!selectedProvider) {
      toast.error("Select a provider first");
      return;
    }
    if (selectedServices.length === 0) {
      toast.error("Select at least one service");
      return;
    }
    if (!customerName.trim()) {
      toast.error("Enter your full name");
      return;
    }
    if (!customerPhone.trim()) {
      toast.error("Enter your phone number");
      return;
    }
    if (serviceType === "home-service" && !customerAddress.trim()) {
      toast.error("Enter your service location");
      return;
    }
    if (paymentMethod === "wallet" && walletBalance < totalPrice) {
      toast.error("Insufficient wallet balance");
      return;
    }

    const providerIds = new Set(selectedProvider.services.map((s) => s.id));
    if (selectedServices.some((s) => !providerIds.has(s.id))) {
      toast.error("Reselect services for this provider");
      return;
    }

    setPlacing(true);
    try {
      const result = await bookAppointment.mutateAsync({
        beautyId: selectedProvider.id,
        serviceIds: selectedServices.map((s) => s.id),
        appointmentDate: getAppointmentDate(selectedDate),
        appointmentTime: getAppointmentTime(selectedTime),
        customerName: customerName.trim(),
        customerEmail: user?.email ?? undefined,
        customerPhone: customerPhone.trim(),
        serviceType,
        ...(serviceType === "home-service" && {
          customerAddress: customerAddress.trim(),
          customerLatitude: customerCoords?.lat,
          customerLongitude: customerCoords?.lng,
        }),
        notes: bookingNotes.trim() || undefined,
        paymentMethod,
      });

      if (result.authorization_url) {
        window.location.href = result.authorization_url;
        return;
      }

      setBookedAppointment(result.appointment);
      setBookedProviderPhone(selectedProvider.phone ?? null);
      setBookingOpen(false);
      setSuccessOpen(true);
      toast.success(
        paymentMethod === "wallet"
          ? "Appointment booked and paid"
          : paymentMethod === "paystack"
            ? "Appointment created — complete payment when prompted"
            : "Appointment booked",
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not book appointment");
    } finally {
      setPlacing(false);
    }
  };

  if (!user && !isFixedOyaDropClerkUserId()) {
    return (
      <AppShell title="Oya Glow" subtitle="Beauty & wellness at home">
        <div className="rounded-2xl hairline bg-card p-8 text-center">
          <p className="text-muted-foreground">
            Sign in to browse beauty providers and book appointments.
          </p>
          <Link to="/login" className="mt-4 inline-block">
            <Button>Sign in</Button>
          </Link>
        </div>
      </AppShell>
    );
  }

  const guestReady = isFixedOyaDropClerkUserId() || syncUser.isSuccess;

  return (
    <AppShell title="Oya Glow" subtitle="Beauty & wellness">
      <div className="mb-6 flex items-center gap-3">
        <Link
          to="/app/artisans"
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl hairline transition-colors hover:bg-muted"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <p className="text-xs text-muted-foreground">Powered by OyaDrop</p>
          <p className="text-sm font-medium">Salons & beauty pros</p>
        </div>
      </div>

      {syncUser.isError && (
        <div className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-900 dark:text-amber-100">
          Checkout setup is still connecting.
          <button
            type="button"
            className="ml-2 font-semibold underline"
            onClick={() => syncUser.refetch()}
          >
            Retry
          </button>
        </div>
      )}

      {!guestReady && syncUser.isLoading && (
        <p className="mb-4 text-xs text-muted-foreground">Preparing your booking profile…</p>
      )}

      <div className="relative mb-6">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search salons, braids, nails…"
          className="pl-10"
        />
      </div>

      <section className="space-y-3 pb-24">
        {loadingBusinesses ? (
          Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full rounded-2xl" />
          ))
        ) : filteredBusinesses.length === 0 ? (
          <div className="py-16 text-center">
            <Award className="mx-auto mb-4 h-12 w-12 text-muted-foreground opacity-40" />
            <p className="text-muted-foreground">No beauty businesses found</p>
          </div>
        ) : (
          filteredBusinesses.map((provider) => {
            const inWishlist = wishlistIds.has(provider.id);
            const rating = parseFloat(String(provider.rating ?? "0"));
            const specialties = provider.services.slice(0, 3).map((s) => s.name);
            const priceRange = getPriceRange(provider.services, serviceType);

            return (
              <div
                key={provider.id}
                role="button"
                tabIndex={0}
                onClick={() => {
                  setSelectedProvider(provider);
                  setSelectedServices([]);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedProvider(provider);
                    setSelectedServices([]);
                  }
                }}
                className="flex w-full cursor-pointer gap-4 rounded-2xl p-4 text-left transition-all hairline bg-card hover:bg-muted/30"
              >
                <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-muted">
                  {provider.logo ? (
                    <img src={provider.logo} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full items-center justify-center bg-gradient-to-br from-fuchsia-500/20 to-pink-500/20">
                      <Sparkles className="h-8 w-8 text-fuchsia-400" />
                    </div>
                  )}
                  {provider.isVerified && (
                    <div className="absolute right-1 top-1 rounded-full bg-primary p-1">
                      <Award className="h-3 w-3 text-primary-foreground" />
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-semibold">{provider.businessName || provider.name}</h3>
                      <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        <span>{rating.toFixed(1)}</span>
                        <span>({provider.reviewCount})</span>
                        <span>•</span>
                        <span>{priceRange}</span>
                      </div>
                    </div>
                    <button
                      aria-label="Save to wishlist"
                      type="button"
                      className="rounded-lg p-2 hairline hover:bg-muted"
                      onClick={(e) => toggleWishlist(e, provider.id)}
                      disabled={addWishlist.isPending || removeWishlist.isPending}
                    >
                      <Heart
                        className={
                          "h-5 w-5 " +
                          (inWishlist ? "fill-pink-500 text-pink-500" : "text-muted-foreground")
                        }
                      />
                    </button>
                  </div>

                  {specialties.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {specialties.map((name) => (
                        <span
                          key={name}
                          className="rounded-lg bg-fuchsia-500/10 px-2 py-0.5 text-xs text-fuchsia-600 dark:text-fuchsia-300"
                        >
                          {name}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="mt-2 flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      {provider.city || provider.state || "Nigeria"}
                    </span>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {provider.services.length} service{provider.services.length !== 1 ? "s" : ""}
                    </span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </section>

      {/* Provider detail + services */}
      <Sheet
        open={selectedProvider != null && !bookingOpen && !successOpen}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedProvider(null);
            setSelectedServices([]);
          }
        }}
      >
        <SheetContent side="bottom" className="max-h-[85vh] rounded-t-3xl">
          {selectedProvider && (
            <>
              <SheetHeader>
                <div className="flex items-center gap-3">
                  {selectedProvider.logo ? (
                    <img
                      src={selectedProvider.logo}
                      alt=""
                      className="h-14 w-14 rounded-xl object-cover"
                    />
                  ) : (
                    <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-muted">
                      <Sparkles className="h-7 w-7 text-fuchsia-400" />
                    </div>
                  )}
                  <div>
                    <SheetTitle>
                      {selectedProvider.businessName || selectedProvider.name}
                    </SheetTitle>
                    <div className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      {parseFloat(String(selectedProvider.rating)).toFixed(1)} (
                      {selectedProvider.reviewCount} reviews)
                    </div>
                  </div>
                </div>
              </SheetHeader>

              {selectedProvider.description && (
                <p className="mt-3 text-sm text-muted-foreground">{selectedProvider.description}</p>
              )}

              <div className="mt-4 max-h-[45vh] overflow-y-auto">
                <h3 className="mb-3 text-sm font-semibold">Select services</h3>
                {selectedProvider.services.length === 0 ? (
                  <p className="py-8 text-center text-muted-foreground">No services listed</p>
                ) : (
                  <ul className="space-y-2">
                    {selectedProvider.services.map((service) => {
                      const isSelected = selectedServices.some((s) => s.id === service.id);
                      return (
                        <li key={service.id}>
                          <button
                            type="button"
                            onClick={() => toggleService(service)}
                            className={
                              "flex w-full items-start gap-3 rounded-xl p-3 text-left transition-colors hairline " +
                              (isSelected
                                ? "border-fuchsia-500/50 bg-fuchsia-500/10"
                                : "bg-card hover:bg-muted/40")
                            }
                          >
                            {service.icon ? (
                              <img
                                src={service.icon}
                                alt=""
                                className="h-10 w-10 rounded-lg object-cover"
                              />
                            ) : (
                              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted text-lg">
                                ✨
                              </div>
                            )}
                            <div className="min-w-0 flex-1">
                              <p className="font-semibold">{service.name}</p>
                              {service.description && (
                                <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                                  {service.description}
                                </p>
                              )}
                              <div className="mt-1 flex flex-wrap gap-x-2 text-xs text-muted-foreground">
                                {service.duration && <span>{service.duration}</span>}
                                <span className="font-bold text-primary">
                                  Walk-in: {formatNaira(getServiceAmountByType(service, "walk-in"))}
                                </span>
                                <span className="font-bold text-primary">
                                  Home:{" "}
                                  {formatNaira(getServiceAmountByType(service, "home-service"))}
                                </span>
                              </div>
                            </div>
                            {isSelected && (
                              <CheckCircle className="h-5 w-5 shrink-0 text-fuchsia-500" />
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              {selectedServices.length > 0 && (
                <div className="mt-4 space-y-3 border-t border-border pt-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">
                      {selectedServices.length} service{selectedServices.length > 1 ? "s" : ""} • ~
                      {totalDuration} hrs
                    </span>
                    <span className="text-lg font-bold text-primary">
                      {formatNaira(totalPrice)}
                    </span>
                  </div>
                  <Button className="w-full" onClick={() => setBookingOpen(true)}>
                    Continue to booking
                  </Button>
                </div>
              )}
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* Booking sheet */}
      <Sheet open={bookingOpen} onOpenChange={setBookingOpen}>
        <SheetContent side="bottom" className="max-h-[90vh] overflow-y-auto rounded-t-3xl">
          <SheetHeader>
            <SheetTitle>Book appointment</SheetTitle>
          </SheetHeader>

          <div className="mt-4 space-y-6">
            <div>
              <p className="mb-3 text-sm font-semibold">Service type</p>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { value: "walk-in" as const, label: "Walk in", desc: "Visit the salon" },
                  {
                    value: "home-service" as const,
                    label: "Home service",
                    desc: "Pro comes to you",
                  },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setServiceType(opt.value)}
                    className={
                      "rounded-xl p-3 text-left hairline transition-colors " +
                      (serviceType === opt.value
                        ? "border-fuchsia-500/50 bg-fuchsia-500/10"
                        : "bg-card hover:bg-muted/40")
                    }
                  >
                    <p className="text-sm font-semibold">{opt.label}</p>
                    <p className="text-xs text-muted-foreground">{opt.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-semibold">Full name *</label>
                <Input value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
              </div>
              <div>
                <label className="mb-2 block text-sm font-semibold">Phone *</label>
                <Input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                />
              </div>
            </div>

            <div>
              <p className="mb-3 text-sm font-semibold">Date</p>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { value: "today", label: "Today" },
                  { value: "tomorrow", label: "Tomorrow" },
                  { value: "later", label: "Later" },
                ].map((d) => (
                  <button
                    key={d.value}
                    type="button"
                    onClick={() => setSelectedDate(d.value)}
                    className={
                      "rounded-xl p-3 text-center text-sm font-semibold hairline " +
                      (selectedDate === d.value
                        ? "border-fuchsia-500/50 bg-fuchsia-500/10"
                        : "bg-card")
                    }
                  >
                    <Calendar className="mx-auto mb-1 h-4 w-4" />
                    {d.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-3 text-sm font-semibold">Preferred time</p>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { value: "morning", label: "Morning", sub: "8–12" },
                  { value: "afternoon", label: "Afternoon", sub: "12–5" },
                  { value: "evening", label: "Evening", sub: "5–8" },
                ].map((t) => (
                  <button
                    key={t.value}
                    type="button"
                    onClick={() => setSelectedTime(t.value)}
                    className={
                      "rounded-xl p-3 text-center text-sm font-semibold hairline " +
                      (selectedTime === t.value
                        ? "border-fuchsia-500/50 bg-fuchsia-500/10"
                        : "bg-card")
                    }
                  >
                    <Clock className="mx-auto mb-1 h-4 w-4" />
                    {t.label}
                    <p className="text-xs font-normal text-muted-foreground">{t.sub}</p>
                  </button>
                ))}
              </div>
            </div>

            {serviceType === "home-service" && (
              <div>
                <label className="mb-2 block text-sm font-semibold">Service location *</label>
                <ServiceAddressField
                  value={customerAddress}
                  disabled={placing}
                  onChange={(address, coords) => {
                    setCustomerAddress(address);
                    setCustomerCoords(coords ?? null);
                  }}
                />
              </div>
            )}

            <div>
              <label className="mb-2 block text-sm font-semibold">Notes (optional)</label>
              <textarea
                value={bookingNotes}
                onChange={(e) => setBookingNotes(e.target.value)}
                rows={3}
                placeholder="Any special requests…"
                className="w-full resize-none rounded-xl border border-border bg-background px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>

            <div>
              <p className="mb-3 text-sm font-semibold">Payment method</p>
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setPaymentMethod("wallet")}
                  className={
                    "flex w-full items-center gap-3 rounded-xl p-4 text-left hairline " +
                    (paymentMethod === "wallet" ? "border-primary/50 bg-primary/10" : "bg-card")
                  }
                >
                  <Wallet className="h-5 w-5 text-primary" />
                  <div className="flex-1">
                    <p className="font-semibold">OyaDrop wallet</p>
                    <p className="text-xs text-muted-foreground">
                      Balance: {formatNaira(walletBalance)}
                    </p>
                  </div>
                  {paymentMethod === "wallet" && walletBalance < totalPrice && (
                    <span className="text-xs text-destructive">Insufficient</span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod("paystack")}
                  className={
                    "flex w-full items-center gap-3 rounded-xl p-4 text-left hairline " +
                    (paymentMethod === "paystack" ? "border-blue-500/50 bg-blue-500/10" : "bg-card")
                  }
                >
                  <CreditCard className="h-5 w-5 text-blue-500" />
                  <div>
                    <p className="font-semibold">Paystack</p>
                    <p className="text-xs text-muted-foreground">Card or bank transfer</p>
                  </div>
                </button>
                {cashOnDeliveryEnabled && (
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("cash")}
                    className={
                      "flex w-full items-center gap-3 rounded-xl p-4 text-left hairline " +
                      (paymentMethod === "cash" ? "border-amber-500/50 bg-amber-500/10" : "bg-card")
                    }
                  >
                    <Banknote className="h-5 w-5 text-amber-500" />
                    <div>
                      <p className="font-semibold">Pay on arrival</p>
                      <p className="text-xs text-muted-foreground">Cash at appointment</p>
                    </div>
                  </button>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-fuchsia-500/20 bg-fuchsia-500/5 p-4">
              <p className="mb-2 text-sm font-bold text-fuchsia-600 dark:text-fuchsia-300">
                Booking summary
              </p>
              <ul className="space-y-1 text-sm">
                {selectedServices.map((s) => (
                  <li key={s.id} className="flex justify-between">
                    <span className="text-muted-foreground">{s.name}</span>
                    <span>{formatNaira(getServiceAmountByType(s, serviceType))}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-2 flex justify-between border-t border-fuchsia-500/20 pt-2 font-bold">
                <span>Total</span>
                <span className="text-primary">{formatNaira(totalPrice)}</span>
              </div>
            </div>

            <Button
              className="w-full"
              disabled={
                placing ||
                selectedServices.length === 0 ||
                (paymentMethod === "wallet" && walletBalance < totalPrice) ||
                (serviceType === "home-service" && !customerAddress.trim())
              }
              onClick={() => void handleBook()}
            >
              {placing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Booking…
                </>
              ) : paymentMethod === "wallet" ? (
                <>Pay {formatNaira(totalPrice)}</>
              ) : (
                <>Confirm booking</>
              )}
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      {/* Success */}
      <Sheet
        open={successOpen}
        onOpenChange={(open) => {
          setSuccessOpen(open);
          if (!open) {
            setBookedAppointment(null);
            setBookedProviderPhone(null);
            resetBookingState();
          }
        }}
      >
        <SheetContent side="bottom" className="rounded-t-3xl">
          <div className="py-4 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-fuchsia-500">
              <CheckCircle className="h-10 w-10 text-white" />
            </div>
            <h2 className="font-display text-2xl">Booking confirmed!</h2>
            {bookedAppointment && (
              <p className="mt-1 text-sm text-muted-foreground">
                ID: {bookedAppointment.appointmentId}
              </p>
            )}
          </div>

          {bookedAppointment && (
            <div className="rounded-xl border border-fuchsia-500/20 bg-fuchsia-500/5 p-4 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Date</span>
                <span>{new Date(bookedAppointment.appointmentDate).toLocaleDateString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Time</span>
                <span>{bookedAppointment.appointmentTime}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Total</span>
                <span className="font-bold text-primary">
                  {formatNaira(bookedAppointment.totalPrice)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Payment</span>
                <span className="capitalize">{paymentMethod}</span>
              </div>
            </div>
          )}

          <div className="mt-4 flex gap-2">
            <Button
              variant="outline"
              className="flex-1"
              onClick={async () => {
                if (!bookedAppointment) return;
                const text = `Oya Glow booking\nID: ${bookedAppointment.appointmentId}\nDate: ${new Date(bookedAppointment.appointmentDate).toLocaleDateString()}\nTime: ${bookedAppointment.appointmentTime}\nTotal: ${formatNaira(bookedAppointment.totalPrice)}`;
                if (navigator.share) {
                  try {
                    await navigator.share({ title: "Beauty appointment", text });
                  } catch {
                    /* cancelled */
                  }
                } else {
                  await navigator.clipboard.writeText(text);
                  toast.success("Details copied");
                }
              }}
            >
              <Share2 className="h-4 w-4" />
              Share
            </Button>
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => {
                if (!bookedAppointment) return;
                const html = `<html><body><h1>Oya Glow Receipt</h1><p>ID: ${bookedAppointment.appointmentId}</p><p>Total: ${formatNaira(bookedAppointment.totalPrice)}</p></body></html>`;
                const blob = new Blob([html], { type: "text/html" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = `beauty-${bookedAppointment.appointmentId}.html`;
                a.click();
                URL.revokeObjectURL(url);
              }}
            >
              <Download className="h-4 w-4" />
              Download
            </Button>
          </div>

          {bookedProviderPhone && (
            <a href={`tel:${bookedProviderPhone}`} className="mt-3 block">
              <Button variant="outline" className="w-full">
                <Phone className="h-4 w-4" />
                Call provider
              </Button>
            </a>
          )}

          <Link to="/app/artisans" className="mt-3 block">
            <Button className="w-full">Back to home services</Button>
          </Link>
        </SheetContent>
      </Sheet>
    </AppShell>
  );
}
