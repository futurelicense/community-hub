import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import { queryKeys } from "@/lib/query-keys";
import { useAuth } from "@/contexts/AuthContext";

export function useProducts() {
  return useQuery({
    queryKey: queryKeys.products,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*, vendors(name)")
        .order("name");
      if (error) throw error;
      return (data ?? []).map((p) => ({
        ...p,
        price: Number(p.price),
        vendor: (p.vendors as { name: string } | null)?.name ?? "Vendor",
        emoji: p.emoji ?? "📦",
        name: p.name ?? "Product",
        category: p.category ?? "General",
      }));
    },
  });
}

export function useCart() {
  const { membership } = useAuth();
  const memberId = membership?.id;

  return useQuery({
    queryKey: queryKeys.cart(memberId ?? ""),
    enabled: Boolean(memberId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("cart_items")
        .select("*, products(*, vendors(name))")
        .eq("member_id", memberId!);
      if (error) throw error;

      return (data ?? []).map((row) => {
        const p = row.products as {
          id: string;
          name: string;
          price: number;
          vendors?: { name: string };
        };
        return {
          id: p.id,
          name: p.name,
          price: Number(p.price),
          qty: row.qty,
          vendor: p.vendors?.name ?? "Vendor",
        };
      });
    },
  });
}

export function useCartMutations() {
  const qc = useQueryClient();
  const { membership } = useAuth();
  const memberId = membership?.id;

  const invalidate = () => {
    if (memberId) qc.invalidateQueries({ queryKey: queryKeys.cart(memberId) });
  };

  const addToCart = useMutation({
    mutationFn: async (productId: string) => {
      const { data: existing } = await supabase
        .from("cart_items")
        .select("id, qty")
        .eq("member_id", memberId!)
        .eq("product_id", productId)
        .maybeSingle();

      if (existing) {
        const { error } = await supabase
          .from("cart_items")
          .update({ qty: existing.qty + 1 })
          .eq("id", existing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("cart_items").insert({
          member_id: memberId!,
          product_id: productId,
          qty: 1,
        });
        if (error) throw error;
      }
    },
    onSuccess: invalidate,
  });

  const changeQty = useMutation({
    mutationFn: async ({ productId, delta }: { productId: string; delta: number }) => {
      const { data: item } = await supabase
        .from("cart_items")
        .select("id, qty")
        .eq("member_id", memberId!)
        .eq("product_id", productId)
        .single();
      if (!item) return;

      const next = item.qty + delta;
      if (next <= 0) {
        await supabase.from("cart_items").delete().eq("id", item.id);
      } else {
        await supabase.from("cart_items").update({ qty: next }).eq("id", item.id);
      }
    },
    onSuccess: invalidate,
  });

  const removeItem = useMutation({
    mutationFn: async (productId: string) => {
      await supabase
        .from("cart_items")
        .delete()
        .eq("member_id", memberId!)
        .eq("product_id", productId);
    },
    onSuccess: invalidate,
  });

  const checkout = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("checkout_cart");
      if (error) throw error;
      return data as { order_id?: string; balance?: number };
    },
    onSuccess: () => {
      invalidate();
      if (memberId) qc.invalidateQueries({ queryKey: queryKeys.wallet(memberId) });
    },
  });

  return { addToCart, changeQty, removeItem, checkout };
}
