import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  Search,
  ShoppingCart,
  Plus,
  Minus,
  MapPin,
  Clock,
  CheckCircle,
  Store,
  Star,
  TrendingUp,
  Loader2,
  Wallet,
  CreditCard,
  Banknote,
  Download,
  Receipt,
  Share2,
  LocateFixed,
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
  type OyaProduct,
} from "@/lib/oyadrop-api";
import {
  useAddToSupermarketCart,
  useCashOnDeliveryStatus,
  useCreateSupermarketOrder,
  useGeofenceActive,
  useOyaDropWalletStats,
  usePaySupermarketOrderPaystack,
  usePaySupermarketOrderWallet,
  usePublicSupermarkets,
  useRemoveFromSupermarketCart,
  useSupermarketCart,
  useSupermarketProducts,
  useSyncOyaDropUser,
  useUpdateSupermarketCartItem,
  isFixedOyaDropClerkUserId,
} from "@/hooks/useOyaBuy";
import { forwardGeocode, getCurrentPosition, reverseGeocodeClient } from "@/lib/location";

function formatNaira(amount: number) {
  return `₦${amount.toLocaleString("en-NG", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
}

type PaymentMethod = "cash" | "wallet" | "paystack";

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

export function OyaBuyExperience() {
  const { user, profile } = useAuth();
  const syncUser = useSyncOyaDropUser();
  const { data: supermarkets, isLoading: loadingSupermarkets } = usePublicSupermarkets();
  const [selectedSupermarket, setSelectedSupermarket] = useState<number | null>(null);
  const { data: products, isLoading: loadingProducts } =
    useSupermarketProducts(selectedSupermarket);
  const { data: cartItems = [], isLoading: loadingCart } = useSupermarketCart();
  const { data: cashOnDeliveryEnabled = false } = useCashOnDeliveryStatus();
  const { data: walletBalance = 0 } = useOyaDropWalletStats();
  const { data: geofences = [] } = useGeofenceActive();

  const addToCart = useAddToSupermarketCart();
  const updateCart = useUpdateSupermarketCartItem();
  const removeFromCart = useRemoveFromSupermarketCart();
  const createOrder = useCreateSupermarketOrder();
  const payWallet = usePaySupermarketOrderWallet();
  const payPaystack = usePaySupermarketOrderPaystack();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [successOpen, setSuccessOpen] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState<OyaOrder | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [deliveryCoords, setDeliveryCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [placing, setPlacing] = useState(false);

  useEffect(() => {
    if (supermarkets?.length && selectedSupermarket == null) {
      setSelectedSupermarket(supermarkets[0].id);
    }
  }, [supermarkets, selectedSupermarket]);

  useEffect(() => {
    if (!cashOnDeliveryEnabled && paymentMethod === "cash") {
      setPaymentMethod("wallet");
    }
  }, [cashOnDeliveryEnabled, paymentMethod]);

  const currentSupermarket = useMemo(
    () => supermarkets?.find((s) => s.id === selectedSupermarket) ?? supermarkets?.[0],
    [supermarkets, selectedSupermarket],
  );

  const storeCoords = useMemo(() => {
    const lat = parseCoord(currentSupermarket?.latitude);
    const lng = parseCoord(currentSupermarket?.longitude);
    return lat != null && lng != null ? { lat, lng } : null;
  }, [currentSupermarket]);

  const distanceKm = useMemo(() => {
    if (!storeCoords || !deliveryCoords) return 0;
    return haversineKm(storeCoords.lat, storeCoords.lng, deliveryCoords.lat, deliveryCoords.lng);
  }, [storeCoords, deliveryCoords]);

  const deliveryFee = distanceKm > 0 ? distanceKm * OYA_BUY_RATE_PER_KM : 0;

  const geofenceState = useMemo(() => {
    if (!geofences.length) return { enabled: true, reason: null as string | null };
    if (!deliveryCoords) {
      return {
        enabled: false,
        reason: "Set your delivery location to check delivery availability.",
      };
    }
    const match = geofences.find((g) => pointInPolygon(deliveryCoords, g.ranges));
    if (!match) {
      return { enabled: false, reason: "Delivery is unavailable for this location." };
    }
    const base = Number(match.basePrice);
    if (!Number.isFinite(base) || base <= 0) {
      return {
        enabled: false,
        reason: "Delivery is disabled because this area has no base price configured.",
      };
    }
    return { enabled: true, reason: null };
  }, [geofences, deliveryCoords]);

  const categories = useMemo(() => {
    if (!products?.length) return ["All"];
    const cats = new Set(products.map((p) => p.category).filter(Boolean) as string[]);
    return ["All", ...Array.from(cats).sort()];
  }, [products]);

  const filteredProducts = useMemo(() => {
    if (!products) return [];
    const q = searchQuery.toLowerCase();
    return products.filter((p) => {
      const matchesSearch =
        p.name.toLowerCase().includes(q) || (p.description?.toLowerCase().includes(q) ?? false);
      const matchesCat = selectedCategory === "All" || p.category === selectedCategory;
      return matchesSearch && matchesCat;
    });
  }, [products, searchQuery, selectedCategory]);

  const cart = useMemo(
    () =>
      cartItems.map((item) => ({
        ...item.product,
        quantity: item.quantity,
        cartItemId: item.id,
      })),
    [cartItems],
  );

  const cartTotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const cartItemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const totalAmount = cartTotal + deliveryFee;

  const handleAddToCart = (product: OyaProduct) => {
    if (!product.isAvailable || product.stock <= 0 || !selectedSupermarket) return;
    addToCart.mutate({
      productId: product.id,
      supermarketId: selectedSupermarket,
      quantity: 1,
    });
  };

  const handleUpdateQty = (productId: number, delta: number) => {
    const item = cart.find((c) => c.id === productId);
    if (!item) return;
    const next = item.quantity + delta;
    if (next <= 0) removeFromCart.mutate(productId);
    else updateCart.mutate({ productId, quantity: next });
  };

  const handlePlaceOrder = async () => {
    if (!geofenceState.enabled) {
      toast.error("Delivery unavailable", { description: geofenceState.reason ?? undefined });
      return;
    }
    if (!selectedSupermarket || cart.length === 0) {
      toast.error("Cart is empty");
      return;
    }
    if (!deliveryAddress.trim()) {
      toast.error("Delivery address required");
      return;
    }
    if (!user) {
      toast.error("Sign in required");
      return;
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

    if (paymentMethod === "wallet" && walletBalance < totalAmount) {
      toast.error("Insufficient OyaDrop wallet balance");
      return;
    }

    setPlacing(true);
    try {
      const order = await createOrder.mutateAsync({
        supermarketId: selectedSupermarket,
        deliveryAddress: deliveryAddress.trim(),
        deliveryLatitude: deliveryCoords?.lat,
        deliveryLongitude: deliveryCoords?.lng,
        distance: distanceKm > 0 ? distanceKm : undefined,
        paymentMethod,
        customerName,
        customerEmail,
        customerPhone,
        items: cart.map((item) => ({
          productId: item.id,
          quantity: item.quantity,
          unitPrice: item.price,
        })),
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
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not place order");
    } finally {
      setPlacing(false);
    }
  };

  if (!user && !isFixedOyaDropClerkUserId()) {
    return (
      <AppShell title="Oya Buy" subtitle="Groceries delivered to your door">
        <div className="rounded-2xl hairline bg-card p-8 text-center">
          <p className="text-muted-foreground">Sign in to browse supermarkets and place orders.</p>
          <Link to="/login" className="mt-4 inline-block">
            <Button>Sign in</Button>
          </Link>
        </div>
      </AppShell>
    );
  }

  const guestReady = syncUser.isSuccess;

  return (
    <AppShell
      title="Oya Buy"
      subtitle="Fresh groceries delivered"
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
          to="/app/marketplace"
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl hairline transition-colors hover:bg-muted"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <p className="text-xs text-muted-foreground">Powered by OyaDrop</p>
          <p className="text-sm font-medium">Supermarket delivery</p>
        </div>
      </div>

      {syncUser.isError && (
        <div className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-900 dark:text-amber-100">
          Checkout setup is still connecting. You can browse now — we&apos;ll register you as a
          guest shopper when you add to cart.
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
        <p className="mb-4 text-xs text-muted-foreground">Preparing your guest checkout…</p>
      )}

      {/* Search */}
      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search groceries…"
          className="pl-10"
        />
      </div>

      {/* Categories */}
      <div className="mb-6 flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={
              "shrink-0 rounded-xl px-4 py-2 text-sm font-semibold transition-colors " +
              (selectedCategory === cat
                ? "bg-primary text-primary-foreground"
                : "hairline bg-card text-muted-foreground hover:text-foreground")
            }
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Supermarkets */}
      <section className="mb-8 border-b border-border pb-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg">Choose supermarket</h2>
            <p className="text-xs text-muted-foreground">Select your preferred store</p>
          </div>
          {selectedSupermarket && (
            <button
              type="button"
              className="text-sm font-semibold text-primary"
              onClick={() => setSelectedSupermarket(null)}
            >
              View all
            </button>
          )}
        </div>

        {loadingSupermarkets ? (
          <div className="space-y-3">
            {[1, 2].map((i) => (
              <Skeleton key={i} className="h-24 w-full rounded-2xl" />
            ))}
          </div>
        ) : supermarkets?.length ? (
          <div className="space-y-3">
            {supermarkets.map((sm) => {
              const selected = selectedSupermarket === sm.id;
              const rating = parseFloat(String(sm.rating ?? "0"));
              return (
                <button
                  key={sm.id}
                  type="button"
                  onClick={() => setSelectedSupermarket(sm.id)}
                  className={
                    "flex w-full items-center gap-4 rounded-2xl p-4 text-left transition-all hairline " +
                    (selected ? "border-primary bg-primary/5" : "bg-card hover:bg-muted/30")
                  }
                >
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-muted">
                    {sm.logo ? (
                      <img src={sm.logo} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center">
                        <Store className="h-8 w-8 text-muted-foreground" />
                      </div>
                    )}
                    {selected && (
                      <div className="absolute inset-0 flex items-center justify-center bg-primary/20">
                        <CheckCircle className="h-6 w-6 text-primary" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold">{sm.name}</h3>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                        {rating.toFixed(1)} ({sm.reviewCount ?? 0})
                      </span>
                      {sm.city && <span>• {sm.city}</span>}
                      <span>• 30–45 min</span>
                    </div>
                  </div>
                  {selected && <TrendingUp className="h-5 w-5 shrink-0 text-primary" />}
                </button>
              );
            })}
          </div>
        ) : (
          <p className="py-8 text-center text-muted-foreground">No supermarkets available</p>
        )}
      </section>

      {/* Products */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg">
            {selectedSupermarket ? `${currentSupermarket?.name ?? ""} products` : "Products"}
          </h2>
          <span className="text-sm text-muted-foreground">{filteredProducts.length} items</span>
        </div>

        {loadingProducts ? (
          <div className="grid grid-cols-2 gap-3 pb-24 md:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="aspect-[3/4] w-full rounded-2xl" />
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <p className="py-12 text-center text-muted-foreground">No products found</p>
        ) : (
          <div className="grid grid-cols-2 gap-3 pb-24 md:grid-cols-3 lg:grid-cols-4">
            {filteredProducts.map((product) => {
              const inStock = product.isAvailable && product.stock > 0;
              const discount = product.discount ? parseFloat(String(product.discount)) : null;
              return (
                <article
                  key={product.id}
                  className="overflow-hidden rounded-2xl hairline bg-card animate-in fade-in duration-300"
                >
                  <div className="relative aspect-square bg-muted">
                    {product.image ? (
                      <img src={product.image} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center">
                        <Store className="h-10 w-10 text-muted-foreground" />
                      </div>
                    )}
                    {discount != null && discount > 0 && (
                      <span className="absolute right-2 top-2 rounded-lg bg-destructive px-2 py-0.5 text-xs font-bold text-destructive-foreground">
                        -{discount}
                        {product.discountType === "percentage" ? "%" : "₦"}
                      </span>
                    )}
                    {!inStock && (
                      <div className="absolute inset-0 flex items-center justify-center bg-background/70">
                        <span className="text-sm font-semibold">Out of stock</span>
                      </div>
                    )}
                  </div>
                  <div className="p-3">
                    <h3 className="line-clamp-1 text-sm font-semibold">{product.name}</h3>
                    {product.description && (
                      <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                        {product.description}
                      </p>
                    )}
                    <div className="mt-2 flex items-end justify-between">
                      <div>
                        <p className="text-lg font-bold text-primary">
                          {formatNaira(product.price)}
                        </p>
                        {product.unit && (
                          <p className="text-xs text-muted-foreground">{product.unit}</p>
                        )}
                      </div>
                      {product.stock > 0 && (
                        <p className="text-xs text-muted-foreground">Stock: {product.stock}</p>
                      )}
                    </div>
                    <Button
                      className="mt-3 w-full text-sm"
                      disabled={!inStock || addToCart.isPending}
                      onClick={() => handleAddToCart(product)}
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

      {/* Cart sheet */}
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
                        <Store className="h-6 w-6 text-muted-foreground" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{item.name}</p>
                      <p className="text-sm font-bold text-primary">
                        {formatNaira(item.price * item.quantity)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        aria-label="Decrease quantity"
                        type="button"
                        className="rounded-lg bg-background p-1.5 hairline"
                        onClick={() => handleUpdateQty(item.id, -1)}
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="w-6 text-center text-sm font-bold">{item.quantity}</span>
                      <button
                        aria-label="Increase quantity"
                        type="button"
                        className="rounded-lg bg-background p-1.5 hairline disabled:opacity-40"
                        disabled={item.quantity >= item.stock}
                        onClick={() => handleUpdateQty(item.id, 1)}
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
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Delivery (est.)</span>
                <span>{deliveryCoords ? formatNaira(deliveryFee) : "At checkout"}</span>
              </div>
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

      {/* Checkout sheet */}
      <Sheet open={checkoutOpen} onOpenChange={setCheckoutOpen}>
        <SheetContent side="bottom" className="max-h-[90vh] overflow-y-auto rounded-t-3xl">
          <SheetHeader>
            <SheetTitle>Checkout</SheetTitle>
          </SheetHeader>

          <div className="mt-4 space-y-6">
            {currentSupermarket && (
              <div className="rounded-xl border border-primary/20 bg-primary/5 p-3">
                <div className="flex gap-2">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <div>
                    <p className="text-xs text-muted-foreground">Store</p>
                    <p className="text-sm font-medium">{currentSupermarket.name}</p>
                    {currentSupermarket.address && (
                      <p className="text-xs text-muted-foreground">{currentSupermarket.address}</p>
                    )}
                  </div>
                </div>
              </div>
            )}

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
              {storeCoords && deliveryCoords && distanceKm > 0 && (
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
              )}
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
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Delivery fee</span>
                  <span>{formatNaira(deliveryFee)}</span>
                </div>
                {distanceKm > 0 && (
                  <p className="text-xs text-muted-foreground">
                    {distanceKm.toFixed(1)} km × {formatNaira(OYA_BUY_RATE_PER_KM)}/km
                  </p>
                )}
                <div className="flex justify-between border-t border-primary/20 pt-2 font-bold">
                  <span>Total</span>
                  <span className="text-primary">{formatNaira(totalAmount)}</span>
                </div>
              </div>
            </div>

            {!geofenceState.enabled && geofenceState.reason && (
              <p className="text-xs text-destructive">{geofenceState.reason}</p>
            )}

            <Button
              className="w-full"
              disabled={
                placing ||
                !deliveryAddress.trim() ||
                !geofenceState.enabled ||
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

      {/* Success sheet */}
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
                const text = `Oya Buy receipt\nOrder: ${orderSuccess.orderId}\nTotal: ${formatNaira(orderSuccess.totalAmount ?? totalAmount)}`;
                if (navigator.share) {
                  try {
                    await navigator.share({ title: "Order receipt", text });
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
                const html = `<html><body><h1>Oya Buy Receipt</h1><p>Order: ${orderSuccess.orderId}</p><p>Total: ${formatNaira(orderSuccess.totalAmount ?? totalAmount)}</p></body></html>`;
                const blob = new Blob([html], { type: "text/html" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = `order-${orderSuccess.orderId}.html`;
                a.click();
                URL.revokeObjectURL(url);
              }}
            >
              <Download className="h-4 w-4" />
              Download
            </Button>
          </div>
          <Link to="/app/marketplace" className="mt-4 block">
            <Button className="w-full">Back to marketplace</Button>
          </Link>
        </SheetContent>
      </Sheet>
    </AppShell>
  );
}
