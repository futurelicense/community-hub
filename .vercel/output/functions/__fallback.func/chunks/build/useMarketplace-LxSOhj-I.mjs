import { u as useAuth, f as useQuery, d as supabase, q as queryKeys, i as useQueryClient } from "./router-Cl2LaYqZ.mjs";
import { u as useMutation } from "./useMutation-C5bwjhcQ.mjs";
function useProducts() {
  return useQuery({
    queryKey: queryKeys.products,
    queryFn: async () => {
      const { data, error } = await supabase.from("products").select("*, vendors(name)").order("name");
      if (error) throw error;
      return (data ?? []).map((p) => ({
        ...p,
        price: Number(p.price),
        vendor: p.vendors?.name ?? "Vendor"
      }));
    }
  });
}
function useCart() {
  const { membership } = useAuth();
  const memberId = membership?.id;
  return useQuery({
    queryKey: queryKeys.cart(memberId ?? ""),
    enabled: Boolean(memberId),
    queryFn: async () => {
      const { data, error } = await supabase.from("cart_items").select("*, products(*, vendors(name))").eq("member_id", memberId);
      if (error) throw error;
      return (data ?? []).map((row) => {
        const p = row.products;
        return {
          id: p.id,
          name: p.name,
          price: Number(p.price),
          qty: row.qty,
          vendor: p.vendors?.name ?? "Vendor"
        };
      });
    }
  });
}
function useCartMutations() {
  const qc = useQueryClient();
  const { membership } = useAuth();
  const memberId = membership?.id;
  const invalidate = () => {
    if (memberId) qc.invalidateQueries({ queryKey: queryKeys.cart(memberId) });
  };
  const addToCart = useMutation({
    mutationFn: async (productId) => {
      const { data: existing } = await supabase.from("cart_items").select("id, qty").eq("member_id", memberId).eq("product_id", productId).maybeSingle();
      if (existing) {
        const { error } = await supabase.from("cart_items").update({ qty: existing.qty + 1 }).eq("id", existing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("cart_items").insert({
          member_id: memberId,
          product_id: productId,
          qty: 1
        });
        if (error) throw error;
      }
    },
    onSuccess: invalidate
  });
  const changeQty = useMutation({
    mutationFn: async ({ productId, delta }) => {
      const { data: item } = await supabase.from("cart_items").select("id, qty").eq("member_id", memberId).eq("product_id", productId).single();
      if (!item) return;
      const next = item.qty + delta;
      if (next <= 0) {
        await supabase.from("cart_items").delete().eq("id", item.id);
      } else {
        await supabase.from("cart_items").update({ qty: next }).eq("id", item.id);
      }
    },
    onSuccess: invalidate
  });
  const removeItem = useMutation({
    mutationFn: async (productId) => {
      await supabase.from("cart_items").delete().eq("member_id", memberId).eq("product_id", productId);
    },
    onSuccess: invalidate
  });
  const checkout = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("checkout_cart");
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      invalidate();
      if (memberId) qc.invalidateQueries({ queryKey: queryKeys.wallet(memberId) });
    }
  });
  return { addToCart, changeQty, removeItem, checkout };
}
export {
  useCartMutations as a,
  useProducts as b,
  useCart as u
};
