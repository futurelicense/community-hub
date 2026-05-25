import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell, Card, Badge } from "@/components/AppShell";
import { formatNaira, timeAgo } from "@/lib/format";
import { ShoppingBag, ArrowRight } from "lucide-react";
import { requireEstateModule } from "@/lib/guards";
import { useOrders } from "@/hooks/useOrders";

export const Route = createFileRoute("/app/orders/")({
  beforeLoad: () => requireEstateModule("marketplace"),
  component: OrdersPage,
});

function OrdersPage() {
  const { data: orders = [], isLoading } = useOrders();

  return (
    <AppShell
      title="My orders"
      subtitle="Marketplace order history and delivery status."
      actions={
        <Link to="/app/marketplace">
          <Badge tone="gold">
            <ShoppingBag className="mr-1 inline h-3 w-3" /> Marketplace
          </Badge>
        </Link>
      }
    >
      {isLoading ? (
        <Card className="!p-8 text-center text-sm text-muted-foreground">Loading orders…</Card>
      ) : orders.length === 0 ? (
        <Card className="!p-12 text-center">
          <ShoppingBag className="mx-auto h-10 w-10 text-gold" />
          <h2 className="mt-4 font-display text-2xl">No orders yet</h2>
          <Link to="/app/marketplace" className="mt-4 inline-flex items-center gap-1 text-sm text-gold hover:underline">
            Browse marketplace <ArrowRight className="h-3 w-3" />
          </Link>
        </Card>
      ) : (
        <div className="space-y-3">
          {orders.map((o) => (
            <Card key={o.id} className="!p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium">Order · {o.id.slice(0, 8).toUpperCase()}</div>
                  <div className="text-xs text-muted-foreground">{timeAgo(o.created_at)}</div>
                </div>
                <div className="text-right">
                  <div className="font-display text-lg text-gold">{formatNaira(o.total)}</div>
                  <Badge tone={o.status === "placed" ? "gold" : "success"}>{o.status}</Badge>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </AppShell>
  );
}
