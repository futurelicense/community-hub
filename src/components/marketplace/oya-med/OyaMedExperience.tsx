import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  Search,
  ShoppingCart,
  Pill,
  Plus,
  Minus,
  MapPin,
  Clock,
  CheckCircle,
  Star,
  Loader2,
  Wallet,
  CreditCard,
  Banknote,
  Download,
  Receipt,
  Share2,
  LocateFixed,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell, Button } from "@/components/AppShell";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useAuth } from "@/contexts/AuthContext";
import {
  OYA_BUY_RATE_PER_KM,
  haversineKm,
  parseCoord,
  pointInPolygon,
  type OyaOrder,
} from "@/lib/oyadrop-api";
import {
  useAddToPharmacyCart,
  useCreatePharmacyOrder,
  useGeofenceActive,
  useOyaDropWalletStats,
  usePayPharmacyPaystack,
  usePayPharmacyWallet,
  usePharmacyCart,
  usePharmacyCashOnDelivery,
  usePharmacyCatalog,
  useRemoveFromPharmacyCart,
  useSyncOyaDropUser,
  useUpdatePharmacyCartQuantity,
  isFixedOyaDropClerkUserId,
  type OyaMedication,
} from "@/hooks/useOyaMed";
import { forwardGeocode, getCurrentPosition, reverseGeocodeClient } from "@/lib/location";

const DEFAULT_BASE_PRICE = 1000;

function formatNaira(amount: number) {
  return `₦${amount.toLocaleString("en-NG", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
}

type PaymentMethod = "cash" | "wallet" | "paystack";
type OrderType = "delivery" | "takeaway";

function DeliveryAddressField({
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
        placeholder="Enter delivery address"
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

export function OyaMedExperience() {
  const { user, profile } = useAuth();
  const syncUser = useSyncOyaDropUser();
  const { data: catalog, isLoading: loadingCatalog } = usePharmacyCatalog();
  const pharmacies = useMemo(() => catalog?.pharmacies ?? [], [catalog?.pharmacies]);
  const medications = useMemo(() => catalog?.medications ?? [], [catalog?.medications]);

  const [selectedPharmacyId, setSelectedPharmacyId] = useState<number | null>(null);
  const { data: cart = [], isLoading: loadingCart } = usePharmacyCart();
  const { data: cashOnDeliveryEnabled = false } = usePharmacyCashOnDelivery();
  const { data: walletBalance = 0 } = useOyaDropWalletStats();
  const { data: geofences = [] } = useGeofenceActive();

  const addToCart = useAddToPharmacyCart();
  const updateCartQty = useUpdatePharmacyCartQuantity();
  const removeFromCart = useRemoveFromPharmacyCart();
  const createOrder = useCreatePharmacyOrder();
  const payWallet = usePayPharmacyWallet();
  const payPaystack = usePayPharmacyPaystack();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [successOpen, setSuccessOpen] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState<OyaOrder | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");
  const [orderType, setOrderType] = useState<OrderType>("delivery");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [deliveryCoords, setDeliveryCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [specialInstructions, setSpecialInstructions] = useState("");
  const [placing, setPlacing] = useState(false);

  useEffect(() => {
    if (pharmacies.length && selectedPharmacyId == null) {
      setSelectedPharmacyId(pharmacies[0].id);
    }
  }, [pharmacies, selectedPharmacyId]);

  useEffect(() => {
    if (!cashOnDeliveryEnabled && paymentMethod === "cash") {
      setPaymentMethod("wallet");
    }
  }, [cashOnDeliveryEnabled, paymentMethod]);

  const currentPharmacy = useMemo(
    () => pharmacies.find((p) => p.id === selectedPharmacyId) ?? pharmacies[0],
    [pharmacies, selectedPharmacyId],
  );

  const pharmacyCoords = useMemo(() => {
    const lat = parseCoord(currentPharmacy?.latitude);
    const lng = parseCoord(currentPharmacy?.longitude);
    return lat != null && lng != null ? { lat, lng } : null;
  }, [currentPharmacy]);

  const distanceKm = useMemo(() => {
    if (orderType !== "delivery" || !pharmacyCoords || !deliveryCoords) return 0;
    return haversineKm(
      pharmacyCoords.lat,
      pharmacyCoords.lng,
      deliveryCoords.lat,
      deliveryCoords.lng,
    );
  }, [orderType, pharmacyCoords, deliveryCoords]);

  const geofenceState = useMemo(() => {
    if (orderType !== "delivery") {
      return { enabled: true, basePrice: DEFAULT_BASE_PRICE, reason: null as string | null };
    }
    if (!geofences.length) {
      return { enabled: true, basePrice: DEFAULT_BASE_PRICE, reason: null };
    }
    if (!deliveryCoords) {
      return {
        enabled: false,
        basePrice: DEFAULT_BASE_PRICE,
        reason: "Set your delivery location to check delivery availability.",
      };
    }
    const match = geofences.find((g) => pointInPolygon(deliveryCoords, g.ranges));
    if (!match) {
      return {
        enabled: false,
        basePrice: DEFAULT_BASE_PRICE,
        reason: "Delivery is unavailable for this location.",
      };
    }
    const base = Number(match.basePrice);
    if (!Number.isFinite(base) || base <= 0) {
      return {
        enabled: false,
        basePrice: DEFAULT_BASE_PRICE,
        reason: "Delivery is disabled because this area has no base price configured.",
      };
    }
    return { enabled: true, basePrice: base, reason: null };
  }, [geofences, deliveryCoords, orderType]);

  const deliveryFee = useMemo(() => {
    if (orderType !== "delivery") return 0;
    const base = geofenceState.basePrice;
    if (!distanceKm || distanceKm <= 0) return base;
    return base + distanceKm * OYA_BUY_RATE_PER_KM;
  }, [orderType, geofenceState.basePrice, distanceKm]);

  const categories = useMemo(() => {
    const cats = new Set<string>(["All"]);
    medications.forEach((med) => {
      if (med.classification) cats.add(med.classification);
    });
    return Array.from(cats);
  }, [medications]);

  const filteredMedications = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return medications.filter((med) => {
      const matchesPharmacy = !selectedPharmacyId || med.pharmacyId === selectedPharmacyId;
      const matchesSearch =
        med.brandName.toLowerCase().includes(q) ||
        med.genericName.toLowerCase().includes(q) ||
        (med.description?.toLowerCase().includes(q) ?? false);
      const matchesCategory = selectedCategory === "All" || med.classification === selectedCategory;
      return (
        matchesPharmacy && matchesSearch && matchesCategory && med.isAvailable && med.stock > 0
      );
    });
  }, [medications, searchQuery, selectedCategory, selectedPharmacyId]);

  const cartTotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const cartItemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const hasPrescriptionItems = cart.some((item) => item.requiresPrescription);
  const totalAmount = cartTotal + deliveryFee;

  const handleAddToCart = (medication: OyaMedication) => {
    if (!medication.isAvailable || medication.stock <= 0) return;
    const pharmacyId = medication.pharmacyId ?? medication.pharmacy?.id;
    if (!pharmacyId) {
      toast.error("Pharmacy not found for this medication");
      return;
    }
    if (!selectedPharmacyId) setSelectedPharmacyId(pharmacyId);
    addToCart.mutate({
      medicationId: medication.id,
      pharmacyId,
      quantity: 1,
    });
  };

  const handleUpdateQty = (cartItemId: number, medicationId: number, delta: number) => {
    const item = cart.find((c) => c.id === cartItemId);
    if (!item) return;
    const next = item.quantity + delta;
    if (next <= 0) {
      removeFromCart.mutate(cartItemId);
      return;
    }
    const med = medications.find((m) => m.id === medicationId);
    if (med && next > med.stock) {
      toast.error(`Only ${med.stock} units available`);
      return;
    }
    updateCartQty.mutate({ cartItemId, quantity: next });
  };

  const handlePlaceOrder = async () => {
    if (cart.length === 0) {
      toast.error("Cart is empty");
      return;
    }
    if (!user) {
      toast.error("Sign in required");
      return;
    }
    if (orderType === "delivery") {
      if (!geofenceState.enabled) {
        toast.error("Delivery unavailable", { description: geofenceState.reason ?? undefined });
        return;
      }
      if (!deliveryAddress.trim()) {
        toast.error("Delivery address required");
        return;
      }
    }

    const customerName = profile?.full_name?.trim() || user.email?.split("@")[0] || "Customer";
    const customerEmail = user.email ?? "";
    const customerPhone = profile?.phone?.trim() ?? "";

    if (!customerPhone) {
      toast.error("Phone number required", {
        description: "Add your phone number in profile settings before ordering.",
      });
      return;
    }

    if (hasPrescriptionItems && !specialInstructions.trim()) {
      toast.error("Prescription details required", {
        description: "Add prescription details in special instructions for Rx medications.",
      });
      return;
    }

    if (paymentMethod === "wallet" && walletBalance < totalAmount) {
      toast.error("Insufficient OyaDrop wallet balance");
      return;
    }

    const cartPharmacyIds = new Set(cart.map((item) => item.pharmacyId).filter(Boolean));
    const orderPharmacyId = selectedPharmacyId ?? Array.from(cartPharmacyIds)[0];
    if (!orderPharmacyId) {
      toast.error("Could not determine pharmacy for this order");
      return;
    }

    setPlacing(true);
    try {
      const order = await createOrder.mutateAsync({
        pharmacyId: orderPharmacyId,
        items: cart.map((item) => ({
          medicationId: item.medicationId,
          quantity: item.quantity,
        })),
        customerName,
        customerEmail,
        customerPhone,
        orderType,
        deliveryAddress: orderType === "delivery" ? deliveryAddress.trim() : null,
        deliveryLatitude: orderType === "delivery" ? deliveryCoords?.lat : null,
        deliveryLongitude: orderType === "delivery" ? deliveryCoords?.lng : null,
        distance: orderType === "delivery" && distanceKm > 0 ? distanceKm : null,
        specialInstructions: specialInstructions.trim() || null,
        paymentMethod,
      });

      if (paymentMethod === "paystack") {
        const pay = await payPaystack.mutateAsync(order.orderId);
        if (pay.authorization_url) {
          window.location.href = pay.authorization_url;
          return;
        }
      }

      if (paymentMethod === "wallet") {
        try {
          const paid = await payWallet.mutateAsync(order.orderId);
          setOrderSuccess({ ...order, ...paid.order });
          toast.success("Payment successful");
        } catch (e) {
          setOrderSuccess(order);
          toast.error(e instanceof Error ? e.message : "Wallet payment failed");
        }
      } else {
        setOrderSuccess(order);
        toast.success("Order placed");
      }

      setCheckoutOpen(false);
      setCartOpen(false);
      setSuccessOpen(true);
      setDeliveryAddress("");
      setSpecialInstructions("");
      setDeliveryCoords(null);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not place order");
    } finally {
      setPlacing(false);
    }
  };

  if (!user && !isFixedOyaDropClerkUserId()) {
    return (
      <AppShell title="Oya Med" subtitle="Pharmacy delivery to your door">
        <div className="rounded-2xl hairline bg-card p-8 text-center">
          <p className="text-muted-foreground">
            Sign in to browse pharmacies and order medications.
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
    <AppShell
      title="Oya Med"
      subtitle="Pharmacy & medications"
      actions={
        <Button onClick={() => setCartOpen(true)} className="relative">
          <ShoppingCart className="h-4 w-4" />
          Cart
          {cartItemCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
              {cartItemCount}
            </span>
          )}
        </Button>
      }
    >
      <div className="mb-6 flex items-center gap-3">
        <Link
          to="/app/artisans"
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl hairline transition-colors hover:bg-muted"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <p className="text-xs text-muted-foreground">Powered by OyaDrop</p>
          <p className="text-sm font-medium">Pharmacy delivery</p>
        </div>
      </div>

      {syncUser.isError && (
        <div className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-900 dark:text-amber-100">
          Checkout setup is still connecting. You can browse now — we&apos;ll register you when you
          add to cart.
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
        <p className="mb-4 text-xs text-muted-foreground">Preparing your checkout…</p>
      )}

      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search medications…"
          className="pl-10"
        />
      </div>

      {/* Pharmacies */}
      <section className="mb-8 border-b border-border pb-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg">Choose pharmacy</h2>
            <p className="text-xs text-muted-foreground">Select a verified pharmacy</p>
          </div>
          {selectedPharmacyId && (
            <button
              type="button"
              className="text-sm font-semibold text-primary"
              onClick={() => setSelectedPharmacyId(null)}
            >
              View all
            </button>
          )}
        </div>

        {loadingCatalog ? (
          <div className="space-y-3">
            {[1, 2].map((i) => (
              <Skeleton key={i} className="h-24 w-full rounded-2xl" />
            ))}
          </div>
        ) : pharmacies.length ? (
          <div className="flex gap-3 overflow-x-auto pb-1 scrollbar-hide">
            {pharmacies.map((pharm) => {
              const selected = selectedPharmacyId === pharm.id;
              const rating = parseFloat(String(pharm.rating ?? "0"));
              return (
                <button
                  key={pharm.id}
                  type="button"
                  onClick={() => setSelectedPharmacyId(pharm.id)}
                  className={
                    "flex w-64 shrink-0 flex-col rounded-2xl p-4 text-left transition-all hairline " +
                    (selected ? "border-primary bg-primary/5" : "bg-card hover:bg-muted/30")
                  }
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-muted">
                      {pharm.logo ? (
                        <img src={pharm.logo} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <Pill className="h-6 w-6 text-primary" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate font-semibold">{pharm.name}</h3>
                      <p className="truncate text-xs text-muted-foreground">{pharm.businessName}</p>
                    </div>
                    {selected && <CheckCircle className="h-5 w-5 shrink-0 text-primary" />}
                  </div>
                  {pharm.address && (
                    <p className="mt-2 flex items-center gap-1 truncate text-xs text-muted-foreground">
                      <MapPin className="h-3 w-3 shrink-0" />
                      {pharm.address}
                    </p>
                  )}
                  <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
                    <span className="inline-flex items-center gap-1 text-xs">
                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                      {rating.toFixed(1)} ({pharm.reviewCount ?? 0})
                    </span>
                    {pharm.isVerified && (
                      <span className="rounded-lg bg-emerald-500/10 px-2 py-0.5 text-xs font-semibold text-emerald-600">
                        Verified
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <p className="py-8 text-center text-muted-foreground">No pharmacies available</p>
        )}
      </section>

      {selectedPharmacyId && currentPharmacy && (
        <div className="mb-4 rounded-2xl border border-primary/20 bg-primary/5 p-4">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-muted">
              {currentPharmacy.logo ? (
                <img src={currentPharmacy.logo} alt="" className="h-full w-full object-cover" />
              ) : (
                <Pill className="h-7 w-7 text-primary" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="font-semibold">{currentPharmacy.name}</h3>
              {currentPharmacy.address && (
                <p className="text-sm text-muted-foreground">{currentPharmacy.address}</p>
              )}
            </div>
          </div>
        </div>
      )}

      {selectedPharmacyId && (
        <div className="mb-4 flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setSelectedCategory(category)}
              className={
                "shrink-0 rounded-xl px-4 py-2 text-sm font-semibold transition-colors " +
                (selectedCategory === category
                  ? "bg-primary text-primary-foreground"
                  : "hairline bg-card text-muted-foreground hover:text-foreground")
              }
            >
              {category}
            </button>
          ))}
        </div>
      )}

      {hasPrescriptionItems && (
        <div className="mb-4 rounded-xl border border-primary/30 bg-primary/5 p-4">
          <div className="flex gap-3">
            <Upload className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
            <div>
              <p className="text-sm font-semibold text-primary">Prescription required</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Your cart includes Rx medications. Add prescription details in checkout special
                instructions.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Medications */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg">
            {selectedPharmacyId ? `${currentPharmacy?.name ?? ""} medications` : "Medications"}
          </h2>
          <span className="text-sm text-muted-foreground">{filteredMedications.length} items</span>
        </div>

        {!selectedPharmacyId ? (
          <p className="py-12 text-center text-muted-foreground">
            Select a pharmacy to browse medications
          </p>
        ) : loadingCatalog ? (
          <div className="grid grid-cols-2 gap-3 pb-24 md:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="aspect-[3/4] w-full rounded-2xl" />
            ))}
          </div>
        ) : filteredMedications.length === 0 ? (
          <p className="py-12 text-center text-muted-foreground">No medications found</p>
        ) : (
          <div className="grid grid-cols-2 gap-3 pb-24 md:grid-cols-3 lg:grid-cols-4">
            {filteredMedications.map((med) => {
              const imageUrl = med.primaryImage || med.images?.[0];
              const requiresRx = med.classification !== "OTC";
              const lowStock = med.stock > 0 && med.stock < 10;

              return (
                <article
                  key={med.id}
                  className="overflow-hidden rounded-2xl hairline bg-card animate-in fade-in duration-300"
                >
                  <div className="relative aspect-square bg-muted">
                    {imageUrl ? (
                      <img src={imageUrl} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center">
                        <Pill className="h-10 w-10 text-muted-foreground" />
                      </div>
                    )}
                    {requiresRx && (
                      <span className="absolute left-2 top-2 rounded-lg bg-primary px-2 py-0.5 text-xs font-bold text-primary-foreground">
                        Rx
                      </span>
                    )}
                    {lowStock && (
                      <span className="absolute right-2 top-2 rounded-lg bg-amber-500 px-2 py-0.5 text-xs font-bold text-white">
                        Low stock
                      </span>
                    )}
                  </div>
                  <div className="p-3">
                    <h3 className="line-clamp-1 text-sm font-semibold">{med.brandName}</h3>
                    <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                      {med.genericName} · {med.strength} {med.form}
                    </p>
                    <div className="mt-2 flex items-end justify-between">
                      <p className="text-lg font-bold text-primary">{formatNaira(med.price)}</p>
                      <p className="text-xs text-muted-foreground">Stock: {med.stock}</p>
                    </div>
                    <Button
                      className="mt-3 w-full text-sm"
                      disabled={addToCart.isPending}
                      onClick={() => handleAddToCart(med)}
                    >
                      <Plus className="h-4 w-4" />
                      Add to cart
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Cart */}
      <Sheet open={cartOpen} onOpenChange={setCartOpen}>
        <SheetContent side="bottom" className="max-h-[85vh] rounded-t-3xl">
          <SheetHeader>
            <SheetTitle>Your cart ({cartItemCount})</SheetTitle>
          </SheetHeader>
          <div className="mt-4 flex max-h-[50vh] flex-col overflow-y-auto">
            {loadingCart ? (
              <Skeleton className="h-24 w-full" />
            ) : cart.length === 0 ? (
              <div className="py-12 text-center text-muted-foreground">
                <ShoppingCart className="mx-auto mb-3 h-12 w-12 opacity-40" />
                Your cart is empty
              </div>
            ) : (
              <ul className="space-y-3">
                {cart.map((item) => (
                  <li key={item.id} className="flex items-center gap-3 rounded-xl bg-muted/40 p-3">
                    {item.image ? (
                      <img src={item.image} alt="" className="h-14 w-14 rounded-lg object-cover" />
                    ) : (
                      <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-muted">
                        <Pill className="h-6 w-6 text-muted-foreground" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{item.brandName}</p>
                      {item.pharmacy && (
                        <p className="truncate text-xs text-muted-foreground">
                          {item.pharmacy.name}
                        </p>
                      )}
                      <p className="text-sm font-bold text-primary">
                        {formatNaira(item.price * item.quantity)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        aria-label="Decrease quantity"
                        type="button"
                        className="rounded-lg bg-background p-1.5 hairline"
                        onClick={() => handleUpdateQty(item.id, item.medicationId, -1)}
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="w-6 text-center text-sm font-bold">{item.quantity}</span>
                      <button
                        aria-label="Increase quantity"
                        type="button"
                        className="rounded-lg bg-background p-1.5 hairline"
                        onClick={() => handleUpdateQty(item.id, item.medicationId, 1)}
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
          {cart.length > 0 && (
            <div className="mt-4 space-y-2 border-t border-border pt-4">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <span>{formatNaira(cartTotal)}</span>
              </div>
              {orderType === "delivery" && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Delivery (est.)</span>
                  <span>{deliveryCoords ? formatNaira(deliveryFee) : "At checkout"}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-border pt-2 text-lg font-bold">
                <span>Total</span>
                <span className="text-primary">{formatNaira(totalAmount)}</span>
              </div>
              <Button
                className="w-full"
                onClick={() => {
                  setCartOpen(false);
                  setCheckoutOpen(true);
                }}
              >
                Proceed to checkout
              </Button>
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* Checkout */}
      <Sheet open={checkoutOpen} onOpenChange={setCheckoutOpen}>
        <SheetContent side="bottom" className="max-h-[90vh] overflow-y-auto rounded-t-3xl">
          <SheetHeader>
            <SheetTitle>Checkout</SheetTitle>
          </SheetHeader>

          <div className="mt-4 space-y-6">
            <div>
              <p className="mb-3 text-sm font-semibold">Order type</p>
              <div className="grid grid-cols-2 gap-3">
                {(["delivery", "takeaway"] as const).map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => {
                      setOrderType(type);
                      if (type === "takeaway") setDeliveryCoords(null);
                    }}
                    className={
                      "rounded-xl p-3 text-sm font-semibold capitalize hairline transition-colors " +
                      (orderType === type
                        ? "border-primary/50 bg-primary/10 text-primary"
                        : "bg-card text-muted-foreground")
                    }
                  >
                    {type === "delivery" ? "Delivery" : "Pickup"}
                  </button>
                ))}
              </div>
            </div>

            {currentPharmacy && (
              <div className="rounded-xl border border-primary/20 bg-primary/5 p-3">
                <div className="flex gap-2">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <div>
                    <p className="text-xs text-muted-foreground">Pharmacy</p>
                    <p className="text-sm font-medium">{currentPharmacy.name}</p>
                    {currentPharmacy.address && (
                      <p className="text-xs text-muted-foreground">{currentPharmacy.address}</p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {orderType === "delivery" && (
              <div>
                <label className="mb-2 block text-sm font-semibold">Delivery address *</label>
                <DeliveryAddressField
                  value={deliveryAddress}
                  disabled={placing}
                  onChange={(address, coords) => {
                    setDeliveryAddress(address);
                    setDeliveryCoords(coords ?? null);
                  }}
                />
                {pharmacyCoords && deliveryCoords && distanceKm > 0 && (
                  <>
                    <div className="mt-3 grid grid-cols-3 gap-2">
                      <div className="rounded-lg border border-primary/20 bg-primary/5 p-2 text-center">
                        <MapPin className="mx-auto h-4 w-4 text-primary" />
                        <p className="text-xs text-muted-foreground">Distance</p>
                        <p className="text-sm font-semibold">{distanceKm.toFixed(1)} km</p>
                      </div>
                      <div className="rounded-lg border border-primary/20 bg-primary/5 p-2 text-center">
                        <Clock className="mx-auto h-4 w-4 text-primary" />
                        <p className="text-xs text-muted-foreground">Est. time</p>
                        <p className="text-sm font-semibold">{Math.ceil(distanceKm * 2)} min</p>
                      </div>
                      <div className="rounded-lg border border-primary/20 bg-primary/5 p-2 text-center">
                        <Receipt className="mx-auto h-4 w-4 text-primary" />
                        <p className="text-xs text-muted-foreground">Delivery</p>
                        <p className="text-sm font-bold text-primary">{formatNaira(deliveryFee)}</p>
                      </div>
                    </div>
                    <div className="mt-2 rounded-lg border border-primary/20 bg-primary/5 p-3 text-xs">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Base price</span>
                        <span>{formatNaira(geofenceState.basePrice)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          Distance ({distanceKm.toFixed(1)} km × {formatNaira(OYA_BUY_RATE_PER_KM)})
                        </span>
                        <span>{formatNaira(distanceKm * OYA_BUY_RATE_PER_KM)}</span>
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Special instructions{hasPrescriptionItems ? " *" : " (optional)"}
              </label>
              <textarea
                value={specialInstructions}
                onChange={(e) => setSpecialInstructions(e.target.value)}
                rows={3}
                placeholder={
                  hasPrescriptionItems
                    ? "Include prescription details, doctor name, and any allergies…"
                    : "Any special instructions for delivery…"
                }
                className="w-full resize-none rounded-xl border border-border bg-background px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>

            <div>
              <p className="mb-3 text-sm font-semibold">Payment method *</p>
              <div className="space-y-2">
                {cashOnDeliveryEnabled && (
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("cash")}
                    className={
                      "flex w-full items-center gap-3 rounded-xl p-4 text-left hairline transition-colors " +
                      (paymentMethod === "cash" ? "border-amber-500/50 bg-amber-500/10" : "bg-card")
                    }
                  >
                    <Banknote className="h-5 w-5 text-amber-500" />
                    <div>
                      <p className="font-semibold">Cash on delivery</p>
                      <p className="text-xs text-muted-foreground">Pay when your order arrives</p>
                    </div>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setPaymentMethod("wallet")}
                  className={
                    "flex w-full items-center gap-3 rounded-xl p-4 text-left hairline transition-colors " +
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
                  {paymentMethod === "wallet" && walletBalance < totalAmount && (
                    <span className="text-xs text-destructive">Insufficient</span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod("paystack")}
                  className={
                    "flex w-full items-center gap-3 rounded-xl p-4 text-left hairline transition-colors " +
                    (paymentMethod === "paystack" ? "border-blue-500/50 bg-blue-500/10" : "bg-card")
                  }
                >
                  <CreditCard className="h-5 w-5 text-blue-500" />
                  <div>
                    <p className="font-semibold">Paystack</p>
                    <p className="text-xs text-muted-foreground">Card or bank transfer</p>
                  </div>
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
              <p className="mb-2 text-sm font-bold text-primary">Order summary</p>
              <div className="space-y-1 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Items ({cartItemCount})</span>
                  <span>{formatNaira(cartTotal)}</span>
                </div>
                {orderType === "delivery" && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Delivery fee</span>
                    <span>{formatNaira(deliveryFee)}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-primary/20 pt-2 font-bold">
                  <span>Total</span>
                  <span className="text-primary">{formatNaira(totalAmount)}</span>
                </div>
              </div>
            </div>

            {orderType === "delivery" && !geofenceState.enabled && geofenceState.reason && (
              <p className="text-xs text-destructive">{geofenceState.reason}</p>
            )}

            <Button
              className="w-full"
              disabled={
                placing ||
                (orderType === "delivery" && (!deliveryAddress.trim() || !geofenceState.enabled)) ||
                (hasPrescriptionItems && !specialInstructions.trim()) ||
                (paymentMethod === "wallet" && walletBalance < totalAmount)
              }
              onClick={() => void handlePlaceOrder()}
            >
              {placing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Placing order…
                </>
              ) : paymentMethod === "wallet" ? (
                <>Pay {formatNaira(totalAmount)}</>
              ) : (
                <>Place order</>
              )}
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      {/* Success */}
      <Sheet open={successOpen} onOpenChange={setSuccessOpen}>
        <SheetContent side="bottom" className="rounded-t-3xl">
          <div className="py-4 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary">
              <CheckCircle className="h-10 w-10 text-primary-foreground" />
            </div>
            <h2 className="font-display text-2xl">Order placed!</h2>
            {orderSuccess && (
              <p className="mt-1 text-sm text-muted-foreground">Order ID: {orderSuccess.orderId}</p>
            )}
          </div>
          {orderSuccess && (
            <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 text-sm">
              {orderSuccess.orderOtp && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">OTP</span>
                  <span className="font-bold">{orderSuccess.orderOtp}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-muted-foreground">Total</span>
                <span className="font-bold text-primary">
                  {formatNaira(orderSuccess.totalAmount ?? totalAmount)}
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
                if (!orderSuccess) return;
                const text = `Oya Med receipt\nOrder: ${orderSuccess.orderId}\nOTP: ${orderSuccess.orderOtp ?? "—"}\nTotal: ${formatNaira(orderSuccess.totalAmount ?? totalAmount)}`;
                if (navigator.share) {
                  try {
                    await navigator.share({ title: "Pharmacy order receipt", text });
                  } catch {
                    /* cancelled */
                  }
                } else {
                  await navigator.clipboard.writeText(text);
                  toast.success("Receipt copied");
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
                if (!orderSuccess) return;
                const html = `<html><body><h1>Oya Med Receipt</h1><p>Order: ${orderSuccess.orderId}</p><p>OTP: ${orderSuccess.orderOtp ?? "—"}</p><p>Total: ${formatNaira(orderSuccess.totalAmount ?? totalAmount)}</p></body></html>`;
                const blob = new Blob([html], { type: "text/html" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = `pharmacy-order-${orderSuccess.orderId}.html`;
                a.click();
                URL.revokeObjectURL(url);
              }}
            >
              <Download className="h-4 w-4" />
              Download
            </Button>
          </div>
          <Link to="/app/artisans" className="mt-4 block">
            <Button className="w-full">Back to home services</Button>
          </Link>
        </SheetContent>
      </Sheet>
    </AppShell>
  );
}
