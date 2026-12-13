import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell, Card, Badge, Button } from "@/components/AppShell";
import { formatNaira, timeAgo } from "@/lib/format";
import { getOyaDropSourceLabel } from "@/lib/mirror-oyadrop-order";
import { ShoppingBag, ArrowRight } from "lucide-react";
import { requireEstateModule } from "@/lib/guards";
import { useOrders } from "@/hooks/useOrders";

export const Route = createFileRoute("/app/orders/")({
  beforeLoad: () => requireEstateModule("marketplace"),
  component: OrdersPage,
});

function orderTitle(order: {
  label: string | null;
  source: string;
  external_order_id: string | null;
  id: string;
}): string {
  if (order.label?.trim()) return order.label;
  if (order.external_order_id) {
    return `${getOyaDropSourceLabel(order.source)} · ${order.external_order_id}`;
  }
  return `Order · ${order.id.slice(0, 8).toUpperCase()}`;
}

function statusTone(status: string): "gold" | "success" | "muted" {
  if (status === "completed") return "success";
  if (status === "cancelled") return "muted";
  return "gold";
}

function OrdersPage() {
  const {
    data: orders = [],
    isLoading,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useOrders();

  return (
    <AppShell
      title="My orders"
      subtitle="Orders from Oya Buy, Oya Eat, Oya Med, Oya Wash, Oya Glow, and marketplace."
      actions={
        <Link to="/app/marketplace">
          <Badge tone="gold">
            <ShoppingBag className="mr-1 inline h-3 w-3" /> Marketplace
          </Badge>
        </Link>
      }
    >
      {error && (
        <p role="alert" className="mb-4 text-sm text-destructive">
          Could not load history. Please try again.
        </p>
      )}
      {isLoading ? (
        <Card className="!p-8 text-center text-sm text-muted-foreground">Loading orders…</Card>
      ) : orders.length === 0 ? (
        <Card className="!p-12 text-center">
          <ShoppingBag className="mx-auto h-10 w-10 text-gold" />
          <h2 className="mt-4 font-display text-2xl">No orders yet</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Orders placed via OyaDrop services will appear here automatically.
          </p>
          <Link
            to="/app/marketplace"
            className="mt-4 inline-flex items-center gap-1 text-sm text-gold hover:underline"
          >
            Browse marketplace <ArrowRight className="h-3 w-3" />
          </Link>
        </Card>
      ) : (
        <div className="space-y-3">
          {orders.map((o) => (
            <Card key={o.id} className="!p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-medium">{orderTitle(o)}</div>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <Badge tone="muted">{getOyaDropSourceLabel(o.source)}</Badge>
                    {o.external_order_id ? (
                      <span className="text-xs text-muted-foreground">
                        Ref {o.external_order_id}
                      </span>
                    ) : null}
                  </div>
                  <div className="mt-1 text-xs text-muted-foreground">{timeAgo(o.created_at)}</div>
                </div>
                <div className="shrink-0 text-right">
                  <div className="font-display text-lg text-gold">{formatNaira(o.total)}</div>
                  <Badge tone={statusTone(o.status)}>{o.status}</Badge>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
      {hasNextPage && (
        <Button
          variant="outline"
          className="mt-4"
          disabled={isFetchingNextPage}
          onClick={() => void fetchNextPage()}
        >
          {isFetchingNextPage ? "Loading…" : "Load more orders"}
        </Button>
      )}
    </AppShell>
  );
}
