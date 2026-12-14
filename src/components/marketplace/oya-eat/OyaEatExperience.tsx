import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  Search,
  Star,
  MapPin,
  Store,
  CheckCircle,
  TrendingUp,
  ShoppingCart,
  Sparkles,
  UtensilsCrossed,
  Brain,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell, Button } from "@/components/AppShell";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useAuth } from "@/contexts/AuthContext";
import { haversineKm, parseCoord } from "@/lib/oyadrop-api";
import { formatOyaEatAmount } from "@/lib/oyadrop-format";
import {
  getEatCartExtras,
  normalizeCartLineAddons,
  setEatCartExtras,
  clearEatCartExtras,
} from "@/lib/cart-item-addons";
import {
  cartExtraLineTotal,
  mergeProductsWithCart,
  resolveCartLineProduct,
  shopProductToFastFoodItem,
} from "@/lib/oya-eat-product";
import { isShopOpenNow } from "@/lib/shop-business-hours";
import {
  useAddToOyaEatCart,
  useJoinOyaEatWaitlist,
  useOyaEatCart,
  useOyaShopCategories,
  useOyaAllShopProducts,
  useOyaShops,
  useOyaSmartSuggestion,
  useOyaEatWaitlist,
  usePayOyaEatOrder,
  useOyaDropUserId,
  useSyncOyaDropUser,
  useTrackOyaEatMission,
  useRemoveFromOyaEatCart,
  type OyaShop,
  type OyaShopProduct,
} from "@/hooks/useOyaEat";
import {
  useCashOnDeliveryStatus,
  useOyaDropWalletStats,
  isFixedOyaDropClerkUserId,
} from "@/hooks/useOyaBuy";
import { FastFoodCard } from "./FastFoodCard";
import { AddToCartDialog } from "./AddToCartDialog";
import { OyaEatCheckoutSheet } from "./OyaEatCheckoutSheet";
import { SmartSuggestionSheet } from "./SmartSuggestionSheet";
import type { AddToCartSelection, FastFoodItem } from "./types";

const DEFAULT_XP = 15;

function isListed(p: OyaShopProduct) {
  return p.isAvailable && p.isAvailableForDay !== false;
}

function shopDisplayName(shop: OyaShop) {
  return shop.businessName || shop.name || "Restaurant";
}

export function OyaEatExperience() {
  const { user, profile } = useAuth();
  const oyaUserId = useOyaDropUserId();
  const sync = useSyncOyaDropUser();
  const { mutate: trackMission } = useTrackOyaEatMission();

  const [selectedRestaurantId, setSelectedRestaurantId] = useState<number | null>(null);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [dialogItem, setDialogItem] = useState<FastFoodItem | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [locationSheetOpen, setLocationSheetOpen] = useState(false);

  const {
    data: shops = [],
    isLoading: shopsLoading,
    isError: shopsError,
    error: shopsErrorDetail,
    isFetching: shopsFetching,
    refetch: refetchShops,
    isFetched: shopsFetched,
  } = useOyaShops();
  const {
    data: allProducts = [],
    isLoading: allProductsLoading,
    isError: allProductsError,
    error: allProductsErrorDetail,
  } = useOyaAllShopProducts();
  const { data: categories = [] } = useOyaShopCategories();
  const { data: cartItems = [] } = useOyaEatCart();
  const { data: smartSuggestion, isLoading: suggestionLoading } = useOyaSmartSuggestion();
  const { data: waitlist = [] } = useOyaEatWaitlist();
  const { data: walletBalance = 0 } = useOyaDropWalletStats();
  const { data: cashEnabled = false } = useCashOnDeliveryStatus();

  const knownProducts = allProducts;

  const productsForCart = useMemo(
    () => mergeProductsWithCart(allProducts, cartItems),
    [allProducts, cartItems],
  );

  const menuProductsRaw = useMemo(() => {
    if (!selectedRestaurantId) return [];
    return allProducts.filter((p) => p.shopId === selectedRestaurantId);
  }, [allProducts, selectedRestaurantId]);

  const addToCart = useAddToOyaEatCart();
  const removeFromCart = useRemoveFromOyaEatCart();
  const joinWaitlist = useJoinOyaEatWaitlist();
  const payOrder = usePayOyaEatOrder();

  useEffect(() => {
    console.log("[Oya Eat] page state", {
      supabaseUserId: user?.id,
      oyaUserId,
      sync: {
        status: sync.status,
        isSuccess: sync.isSuccess,
        isError: sync.isError,
        error: sync.error instanceof Error ? sync.error.message : sync.error,
      },
      shops: {
        count: shops.length,
        loading: shopsLoading,
        fetching: shopsFetching,
        fetched: shopsFetched,
        error: shopsError,
      },
      queryReady: Boolean(oyaUserId) && (isFixedOyaDropClerkUserId() || sync.isSuccess),
      menuProducts: {
        count: menuProductsRaw.length,
        allCount: allProducts.length,
        loading: allProductsLoading,
        error: allProductsError,
        shopId: selectedRestaurantId,
      },
    });
  }, [
    user?.id,
    oyaUserId,
    sync.status,
    sync.isSuccess,
    sync.isError,
    sync.error,
    shops.length,
    shopsLoading,
    shopsFetching,
    shopsFetched,
    shopsError,
    menuProductsRaw.length,
    allProducts.length,
    allProductsLoading,
    allProductsError,
    selectedRestaurantId,
  ]);

  useEffect(() => {
    if (shopsError) {
      console.error("[Oya Eat] shops query error", shopsErrorDetail);
    }
    if (allProductsError) {
      console.error("[Oya Eat] products query error", allProductsErrorDetail);
    }
  }, [shopsError, shopsErrorDetail, allProductsError, allProductsErrorDetail]);

  useEffect(() => {
    if (oyaUserId && sync.isSuccess) {
      trackMission(oyaUserId);
    }
  }, [oyaUserId, sync.isSuccess, trackMission]);

  useEffect(() => {
    if (!suggestionLoading && !smartSuggestion) {
      setLocationSheetOpen(true);
    }
  }, [suggestionLoading, smartSuggestion]);

  const waitlistIds = useMemo(() => new Set(waitlist.map((w) => w.productId)), [waitlist]);

  const xpForProduct = useCallback(
    (product: OyaShopProduct) => {
      if (product.categoryId) {
        const cat = categories.find((c) => c.id === product.categoryId);
        if (cat) return cat.xpReward;
      }
      if (product.category) {
        const cat = categories.find(
          (c) => c.name.toLowerCase() === product.category!.toLowerCase(),
        );
        if (cat) return cat.xpReward;
      }
      return DEFAULT_XP;
    },
    [categories],
  );

  const restaurantsWithCounts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return shops
      .filter((s) => s.isActive !== false)
      .filter((shop) => {
        if (!q) return true;
        return (
          shopDisplayName(shop).toLowerCase().includes(q) ||
          (shop.description?.toLowerCase().includes(q) ?? false) ||
          (shop.address?.toLowerCase().includes(q) ?? false)
        );
      })
      .map((shop) => ({
        shop,
        productCount: knownProducts.filter((p) => p.shopId === shop.id && isListed(p)).length,
        isOpen: isShopOpenNow(shop.businessHours, shop.isActive !== false),
      }))
      .filter((item) => item.productCount > 0)
      .sort((a, b) => {
        if (a.isOpen !== b.isOpen) return a.isOpen ? -1 : 1;
        return (parseFloat(String(b.shop.rating)) || 0) - (parseFloat(String(a.shop.rating)) || 0);
      });
  }, [shops, knownProducts, searchQuery]);

  const menuProducts = useMemo(() => {
    let list = menuProductsRaw.filter(isListed);
    if (selectedCategoryId) {
      list = list.filter((p) => {
        if (p.categoryId?.toString() === selectedCategoryId) return true;
        const cat = categories.find((c) => c.id.toString() === selectedCategoryId);
        return cat && p.category?.toLowerCase() === cat.name.toLowerCase();
      });
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter((p) => {
        const shop = shops.find((s) => s.id === p.shopId);
        return (
          p.name.toLowerCase().includes(q) ||
          (p.description?.toLowerCase().includes(q) ?? false) ||
          (shop ? shopDisplayName(shop).toLowerCase().includes(q) : false)
        );
      });
    }
    return list;
  }, [menuProductsRaw, selectedCategoryId, searchQuery, categories, shops]);

  const suggestedProducts = useMemo(() => {
    if (!smartSuggestion?.latitude || !smartSuggestion?.longitude) return [];
    const userLat = parseCoord(smartSuggestion.latitude);
    const userLng = parseCoord(smartSuggestion.longitude);
    if (userLat == null || userLng == null) return [];

    const cartIds = new Set(cartItems.map((c) => c.shopProductId));
    return knownProducts
      .filter((p) => isListed(p) && p.stock > 0 && !cartIds.has(p.id))
      .map((p) => {
        const shop = shops.find((s) => s.id === p.shopId);
        const lat = parseCoord(shop?.latitude);
        const lng = parseCoord(shop?.longitude);
        if (lat == null || lng == null) return null;
        const distance = haversineKm(userLat, userLng, lat, lng);
        return { ...p, distance };
      })
      .filter((p): p is OyaShopProduct & { distance: number } => p != null && p.distance <= 10)
      .sort((a, b) => a.distance - b.distance)
      .slice(0, 8);
  }, [smartSuggestion, knownProducts, shops, cartItems]);

  const cartTotals = useMemo(() => {
    let subtotal = 0;
    let xp = 0;
    let count = 0;
    const extrasStore = getEatCartExtras();

    for (const item of cartItems) {
      const product = resolveCartLineProduct(item, productsForCart);
      if (!product) continue;
      let line = product.price * item.quantity;
      const { extras } = normalizeCartLineAddons(extrasStore[item.id]);
      for (const extra of extras) {
        line += cartExtraLineTotal(extra, item.quantity);
      }
      subtotal += line;
      xp += xpForProduct(product) * item.quantity;
      count += item.quantity;
    }

    const vat = Math.round(subtotal * 0.075);
    return {
      subtotal,
      vat,
      total: subtotal + vat,
      xp,
      coins: Math.floor(subtotal * 0.0005),
      count,
    };
  }, [cartItems, productsForCart, xpForProduct]);

  const isSelectedOpen = useMemo(() => {
    if (!selectedRestaurantId) return true;
    const shop = shops.find((s) => s.id === selectedRestaurantId);
    return shop ? isShopOpenNow(shop.businessHours, shop.isActive !== false) : true;
  }, [selectedRestaurantId, shops]);

  const handleAddToCart = async (itemId: string, selection?: AddToCartSelection) => {
    const product = knownProducts.find((p) => p.id.toString() === itemId);
    if (!product || !isListed(product) || product.stock <= 0) return;

    const result = await addToCart.mutateAsync({
      shopProductId: product.id,
      shopId: product.shopId,
      quantity: 1,
    });

    if (selection && result?.id) {
      const extras = selection.extras
        .filter((e) => e.selected)
        .map((e) => ({
          name: e.name,
          price: e.price,
          quantity: e.quantity,
        }));
      const complements = selection.complements
        .filter((c) => c.selected)
        .map((c) => ({ name: c.name }));
      if (extras.length || complements.length) {
        setEatCartExtras(result.id, { extras, complements });
      }
    }
  };

  const deliveryAddressJson = smartSuggestion
    ? JSON.stringify({
        address: smartSuggestion.address,
        coordinates:
          smartSuggestion.latitude && smartSuggestion.longitude
            ? {
                lat: parseCoord(smartSuggestion.latitude),
                lng: parseCoord(smartSuggestion.longitude),
              }
            : null,
        city: smartSuggestion.city,
        state: smartSuggestion.state,
        country: smartSuggestion.country ?? "Nigeria",
      })
    : null;

  const handleCheckout = async (
    input: Omit<
      Parameters<typeof payOrder.mutateAsync>[0],
      "shopId" | "customerName" | "customerEmail" | "customerPhone"
    >,
  ) => {
    const shopId = cartItems[0]?.shopId;
    if (!shopId) return;

    try {
      const data = await payOrder.mutateAsync({
        shopId,
        orderType: input.orderType,
        paymentMode: input.paymentMode,
        items: input.items,
        totalAmount: input.totalAmount,
        deliveryAddress: input.deliveryAddress,
        pickupAddress: input.pickupAddress,
        customerName: profile?.full_name?.trim() || user?.email?.split("@")[0] || "Guest",
        customerEmail: user?.email || "",
        customerPhone: profile?.phone || "",
        orderSummary: input.orderSummary,
      });

      clearEatCartExtras();
      setCheckoutOpen(false);

      if (data.authorizationUrl) {
        window.location.href = data.authorizationUrl;
        return;
      }

      toast.success(
        `Order placed!${data.totalXP ? ` +${data.totalXP} XP` : ""}${data.totalCoins ? ` +${data.totalCoins} coins` : ""}`,
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Checkout failed");
    }
  };

  const walletBalanceAmount = walletBalance;
  const waitingForAccount =
    !isFixedOyaDropClerkUserId() && !sync.isSuccess && (sync.isLoading || !sync.isError);
  const restaurantsLoading =
    Boolean(oyaUserId) &&
    (waitingForAccount ||
      ((shopsLoading || shopsFetching) && shops.length === 0 && !shopsError) ||
      (allProductsLoading && allProducts.length === 0 && !allProductsError));
  const menuLoading =
    Boolean(selectedRestaurantId) && allProductsLoading && allProducts.length === 0;
  const syncErrorMsg =
    sync.isError && sync.error instanceof Error
      ? sync.error.message
      : sync.isError
        ? "Sync failed"
        : null;
  const fetchErrorMsg =
    shopsError && shopsErrorDetail instanceof Error
      ? shopsErrorDetail.message
      : allProductsError && allProductsErrorDetail instanceof Error
        ? allProductsErrorDetail.message
        : null;

  const selectedShop = shops.find((s) => s.id === selectedRestaurantId);
  const activeCategories = categories.filter((c) => c.isActive);

  if (!user && !isFixedOyaDropClerkUserId()) {
    return (
      <AppShell title="Oya Eat" subtitle="Hot meals delivered to your door">
        <div className="rounded-2xl hairline bg-card p-8 text-center">
          <p className="text-muted-foreground">Sign in to browse restaurants and order food.</p>
          <Link to="/login" className="mt-4 inline-block">
            <Button>Sign in</Button>
          </Link>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell
      title="Oya Eat"
      subtitle="Hot meals & local favourites"
      actions={
        <Button onClick={() => setCartOpen(true)} className="relative">
          <ShoppingCart className="h-4 w-4" />
          Cart
          {cartTotals.count > 0 && (
            <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
              {cartTotals.count}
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
          <p className="text-sm font-medium">Restaurant delivery</p>
        </div>
      </div>

      {sync.isError && (
        <div className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-900 dark:text-amber-100">
          Checkout setup is still connecting. You can browse now — we&apos;ll sync when you order.
          <button
            type="button"
            className="ml-2 font-semibold underline"
            onClick={() => sync.refetch()}
          >
            Retry
          </button>
        </div>
      )}

      {(syncErrorMsg || fetchErrorMsg) && (
        <div className="mb-4 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {syncErrorMsg && <p>{syncErrorMsg}</p>}
          {fetchErrorMsg && <p>{fetchErrorMsg}</p>}
          {shopsError && (
            <button
              type="button"
              className="mt-2 font-semibold underline"
              onClick={() => void refetchShops()}
            >
              Retry loading restaurants
            </button>
          )}
        </div>
      )}

      {!smartSuggestion ? (
        <button
          type="button"
          onClick={() => setLocationSheetOpen(true)}
          className="mb-4 flex w-full items-center gap-2 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-left text-sm transition-colors hover:bg-primary/10"
        >
          <MapPin className="h-4 w-4 shrink-0 text-primary" />
          <span>Add delivery location for smart picks &amp; delivery</span>
        </button>
      ) : (
        <div className="mb-4 flex items-center justify-between rounded-xl hairline bg-card px-4 py-3 text-sm">
          <div className="flex min-w-0 items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-primary" />
            <span className="truncate text-muted-foreground">{smartSuggestion.address}</span>
          </div>
          <button
            type="button"
            className="shrink-0 text-xs font-semibold text-primary"
            onClick={() => setLocationSheetOpen(true)}
          >
            Change
          </button>
        </div>
      )}

      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search food, restaurants…"
          className="pl-10"
        />
      </div>

      {activeCategories.length > 0 && (
        <div className="mb-6 flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
          <button
            type="button"
            onClick={() => setSelectedCategoryId(null)}
            className={
              "shrink-0 rounded-xl px-4 py-2 text-sm font-semibold transition-colors " +
              (!selectedCategoryId
                ? "bg-primary text-primary-foreground"
                : "hairline bg-card text-muted-foreground hover:text-foreground")
            }
          >
            All
          </button>
          {activeCategories.map((cat) => {
            const active = selectedCategoryId === cat.id.toString();
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategoryId(active ? null : cat.id.toString())}
                className={
                  "shrink-0 rounded-xl px-4 py-2 text-sm font-semibold transition-colors " +
                  (active
                    ? "bg-primary text-primary-foreground"
                    : "hairline bg-card text-muted-foreground hover:text-foreground")
                }
              >
                {cat.name}
                <span className="ml-1 text-xs opacity-80">+{cat.xpReward} XP</span>
              </button>
            );
          })}
        </div>
      )}

      <section className="mb-8 border-b border-border pb-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg">Choose restaurant</h2>
            <p className="text-xs text-muted-foreground">
              {restaurantsWithCounts.length} available near you
            </p>
          </div>
          {selectedRestaurantId && (
            <button
              type="button"
              className="text-sm font-semibold text-primary"
              onClick={() => {
                setSelectedRestaurantId(null);
                setSelectedCategoryId(null);
              }}
            >
              View all
            </button>
          )}
        </div>

        {restaurantsLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-24 w-full rounded-2xl" />
            ))}
          </div>
        ) : restaurantsWithCounts.length === 0 ? (
          <p className="py-8 text-center text-muted-foreground">
            {waitingForAccount
              ? "Connecting to OyaDrop…"
              : searchQuery.trim()
                ? "No restaurants match your search."
                : "No restaurants available right now."}
          </p>
        ) : (
          <div className="space-y-3">
            {restaurantsWithCounts.map(({ shop, productCount, isOpen }) => {
              const selected = selectedRestaurantId === shop.id;
              const rating = parseFloat(String(shop.rating)) || 0;
              return (
                <button
                  key={shop.id}
                  type="button"
                  onClick={() => setSelectedRestaurantId(shop.id)}
                  className={
                    "flex w-full items-center gap-4 rounded-2xl p-4 text-left transition-all hairline " +
                    (selected ? "border-primary bg-primary/5" : "bg-card hover:bg-muted/30")
                  }
                >
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-muted">
                    {shop.logo ? (
                      <img src={shop.logo} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center">
                        <UtensilsCrossed className="h-8 w-8 text-muted-foreground" />
                      </div>
                    )}
                    {selected && (
                      <div className="absolute inset-0 flex items-center justify-center bg-primary/20">
                        <CheckCircle className="h-6 w-6 text-primary" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold">{shopDisplayName(shop)}</h3>
                      <span
                        className={
                          "rounded-md px-1.5 py-0.5 text-xs font-bold uppercase " +
                          (isOpen
                            ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                            : "bg-destructive/15 text-destructive")
                        }
                      >
                        {isOpen ? "Open" : "Closed"}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                        {rating.toFixed(1)} ({shop.reviewCount ?? 0})
                      </span>
                      {shop.city && <span>• {shop.city}</span>}
                      <span>• 15–20 min</span>
                      {productCount > 0 && (
                        <span>
                          • {productCount} {productCount === 1 ? "item" : "items"}
                        </span>
                      )}
                    </div>
                  </div>
                  {selected && <TrendingUp className="h-5 w-5 shrink-0 text-primary" />}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {selectedRestaurantId && (
        <section className="mb-8">
          {!isSelectedOpen && (
            <div className="mb-4 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {selectedShop ? shopDisplayName(selectedShop) : "This restaurant"} is closed. You can
              browse but cannot order yet.
            </div>
          )}

          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg">
              {selectedShop ? shopDisplayName(selectedShop) : "Menu"}
            </h2>
            <span className="text-sm text-muted-foreground">{menuProducts.length} items</span>
          </div>

          {menuLoading ? (
            <div className="grid grid-cols-2 gap-3 pb-24 md:grid-cols-3 lg:grid-cols-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="aspect-[3/4] w-full rounded-2xl" />
              ))}
            </div>
          ) : menuProducts.length === 0 ? (
            <p className="py-12 text-center text-muted-foreground">
              {allProductsError ? "Could not load menu items." : "No items match your filters."}
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-3 pb-24 md:grid-cols-3 lg:grid-cols-4">
              {menuProducts.map((product) => {
                const shop = shops.find((s) => s.id === product.shopId);
                const item = shopProductToFastFoodItem(product, {
                  shopName: shop ? shopDisplayName(shop) : "Restaurant",
                  shopRating: parseFloat(String(shop?.rating)) || 4.5,
                  shopReviews: shop?.reviewCount ?? 0,
                  xpReward: xpForProduct(product),
                  waitlistIds,
                });
                return (
                  <FastFoodCard
                    key={product.id}
                    item={item}
                    isShopOpen={isSelectedOpen}
                    onAddToCart={handleAddToCart}
                    onAddToWaitlist={(id) => joinWaitlist.mutate(id)}
                    onOpenAddToCartDialog={setDialogItem}
                  />
                );
              })}
            </div>
          )}
        </section>
      )}

      {suggestedProducts.length > 0 && (
        <section className="mb-8 pb-8">
          <div className="mb-4 flex items-center gap-2">
            <Brain className="h-5 w-5 text-accent" />
            <div>
              <h2 className="font-display text-lg">Smart picks</h2>
              <p className="text-xs text-muted-foreground">Popular items within 10 km</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
            {suggestedProducts.map((product) => {
              const shop = shops.find((s) => s.id === product.shopId);
              const item = shopProductToFastFoodItem(product, {
                shopName: shop ? shopDisplayName(shop) : "Restaurant",
                shopRating: parseFloat(String(shop?.rating)) || 4.5,
                shopReviews: shop?.reviewCount ?? 0,
                xpReward: xpForProduct(product),
                waitlistIds,
              });
              return (
                <FastFoodCard
                  key={`s-${product.id}`}
                  item={item}
                  onAddToCart={handleAddToCart}
                  onAddToWaitlist={(id) => joinWaitlist.mutate(id)}
                  onOpenAddToCartDialog={setDialogItem}
                />
              );
            })}
          </div>
        </section>
      )}

      {!selectedRestaurantId && !restaurantsLoading && restaurantsWithCounts.length > 0 && (
        <div className="mb-8 flex items-start gap-3 rounded-2xl hairline bg-card p-4">
          <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-gold" />
          <p className="text-sm text-muted-foreground">
            Select a restaurant above to browse its menu and add items to your cart.
          </p>
        </div>
      )}

      <Sheet open={cartOpen} onOpenChange={setCartOpen}>
        <SheetContent side="bottom" className="max-h-[85vh] rounded-t-3xl">
          <SheetHeader>
            <SheetTitle>Your cart ({cartTotals.count})</SheetTitle>
          </SheetHeader>
          <div className="mt-4 flex max-h-[50vh] flex-col overflow-y-auto">
            {cartItems.length === 0 ? (
              <div className="py-12 text-center text-muted-foreground">
                <ShoppingCart className="mx-auto mb-3 h-12 w-12 opacity-40" />
                Your cart is empty
              </div>
            ) : (
              <ul className="space-y-3">
                {cartItems.map((item) => {
                  const product = resolveCartLineProduct(item, productsForCart);
                  const { extras } = normalizeCartLineAddons(getEatCartExtras()[item.id]);
                  let lineTotal = (product?.price ?? 0) * item.quantity;
                  for (const extra of extras) {
                    lineTotal += cartExtraLineTotal(extra, item.quantity);
                  }
                  return (
                    <li
                      key={item.id}
                      className="flex items-center gap-3 rounded-xl bg-muted/40 p-3"
                    >
                      {product?.image ? (
                        <img
                          src={product.image}
                          alt=""
                          className="h-14 w-14 rounded-lg object-cover"
                        />
                      ) : (
                        <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-muted">
                          <Store className="h-6 w-6 text-muted-foreground" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">{product?.name ?? "Item"}</p>
                        {extras.length > 0 && (
                          <p className="text-xs text-muted-foreground">
                            {extras
                              .map(
                                (e) => `${e.name}${(e.quantity ?? 1) > 1 ? ` ×${e.quantity}` : ""}`,
                              )
                              .join(", ")}
                          </p>
                        )}
                        <p className="text-sm font-bold text-primary">
                          {formatOyaEatAmount(lineTotal)}
                        </p>
                        <p className="text-xs text-muted-foreground">Qty {item.quantity}</p>
                      </div>
                      <button
                        aria-label="Remove"
                        type="button"
                        className="rounded-lg p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        onClick={() => removeFromCart.mutate(item.shopProductId)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
          {cartItems.length > 0 && (
            <div className="mt-4 space-y-2 border-t border-border pt-4">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <span>{formatOyaEatAmount(cartTotals.subtotal)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">VAT (7.5%)</span>
                <span>{formatOyaEatAmount(cartTotals.vat)}</span>
              </div>
              <div className="flex justify-between border-t border-border pt-2 text-lg font-bold">
                <span>Total</span>
                <span className="text-primary">{formatOyaEatAmount(cartTotals.total)}</span>
              </div>
              <p className="text-xs text-muted-foreground">
                Earn +{cartTotals.xp} XP on this order
              </p>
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

      {dialogItem && (
        <AddToCartDialog
          item={dialogItem}
          isOpen={Boolean(dialogItem)}
          onClose={() => setDialogItem(null)}
          onConfirm={(sel) => handleAddToCart(dialogItem.id, sel)}
        />
      )}

      {checkoutOpen && (
        <OyaEatCheckoutSheet
          open={checkoutOpen}
          onClose={() => setCheckoutOpen(false)}
          cartItems={cartItems}
          products={productsForCart}
          shops={shops}
          subtotal={cartTotals.subtotal}
          vat={cartTotals.vat}
          total={cartTotals.total}
          xpToEarn={cartTotals.xp}
          coinsToEarn={cartTotals.coins}
          customerName={profile?.full_name?.trim() || user?.email?.split("@")[0] || "Guest"}
          customerEmail={user?.email || ""}
          customerPhone={profile?.phone || ""}
          deliveryAddressJson={deliveryAddressJson}
          cashEnabled={cashEnabled}
          walletBalance={walletBalanceAmount}
          onConfirm={handleCheckout}
        />
      )}

      <SmartSuggestionSheet
        isOpen={locationSheetOpen}
        onClose={() => setLocationSheetOpen(false)}
      />
    </AppShell>
  );
}

export function OyaEatPage() {
  return <OyaEatExperience />;
}
