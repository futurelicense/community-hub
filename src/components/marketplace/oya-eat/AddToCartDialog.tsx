import { useEffect, useMemo, useState } from "react";
import { Plus, Minus, CheckCircle } from "lucide-react";
import { Button } from "@/components/AppShell";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { formatOyaEatAmount } from "@/lib/oyadrop-format";
import {
  computeEatDiscountAmount,
  parseProductComplements,
  parseProductExtras,
} from "@/lib/oya-eat-product";
import type {
  AddToCartSelection,
  ComplementSelection,
  ExtraSelection,
  FastFoodItem,
} from "./types";

type Props = {
  item: FastFoodItem;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (selection: AddToCartSelection) => void;
};

export function AddToCartDialog({ item, isOpen, onClose, onConfirm }: Props) {
  const availableExtras = useMemo(() => parseProductExtras({ extras: item.extras }), [item.extras]);

  const availableComplements = useMemo(
    () => parseProductComplements(item.complements),
    [item.complements],
  );

  const [selectedExtras, setSelectedExtras] = useState<ExtraSelection[]>([]);
  const [selectedComplements, setSelectedComplements] = useState<ComplementSelection[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    setSelectedExtras(
      availableExtras.map((extra) => ({
        name: extra.name || "",
        price: String(extra.price ?? ""),
        quantity: 1,
        selected: false,
      })),
    );
    setSelectedComplements(
      availableComplements.map((c: { name?: string }) => ({
        name: c.name || "",
        selected: false,
      })),
    );
  }, [isOpen, item.id, availableExtras, availableComplements]);

  const discountAmount = useMemo(
    () => computeEatDiscountAmount(item.price, item.discount, item.discountType),
    [item.discount, item.discountType, item.price],
  );

  const extrasTotal = useMemo(
    () =>
      selectedExtras.reduce((sum, extra) => {
        if (!extra.selected) return sum;
        const extraPrice = parseFloat(extra.price) || 0;
        return sum + extraPrice * extra.quantity;
      }, 0),
    [selectedExtras],
  );

  const totalAmount = item.price + extrasTotal - discountAmount;

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="bottom" className="max-h-[90vh] overflow-y-auto rounded-t-3xl">
        <SheetHeader>
          <SheetTitle>Customize order</SheetTitle>
        </SheetHeader>

        <div className="mt-4 space-y-4">
          <div className="flex items-center gap-3 rounded-xl hairline bg-muted/40 p-3">
            <img src={item.image} alt={item.name} className="h-16 w-16 rounded-xl object-cover" />
            <div>
              <h3 className="font-semibold">{item.name}</h3>
              <p className="font-bold text-primary">
                {formatOyaEatAmount(item.price - discountAmount)}
              </p>
            </div>
          </div>

          {selectedComplements.length > 0 && (
            <div>
              <h3 className="mb-2 text-sm font-semibold">Complements (free)</h3>
              <div className="space-y-2">
                {selectedComplements.map((row, index) => (
                  <label
                    key={row.name}
                    className={
                      "flex cursor-pointer items-center gap-3 rounded-xl p-3 hairline " +
                      (row.selected ? "border-primary bg-primary/5" : "bg-card")
                    }
                  >
                    <input
                      type="checkbox"
                      checked={row.selected}
                      onChange={() =>
                        setSelectedComplements((prev) =>
                          prev.map((r, i) => (i === index ? { ...r, selected: !r.selected } : r)),
                        )
                      }
                      className="h-4 w-4 rounded border-border text-primary"
                    />
                    <span className="text-sm">{row.name}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {selectedExtras.length > 0 && (
            <div>
              <h3 className="mb-2 text-sm font-semibold">Extras</h3>
              <div className="space-y-2">
                {selectedExtras.map((extra, index) => (
                  <div
                    key={`${extra.name}-${index}`}
                    className={
                      "rounded-xl p-3 hairline " +
                      (extra.selected ? "border-primary bg-primary/5" : "bg-card")
                    }
                  >
                    <label className="flex cursor-pointer items-center gap-3">
                      <input
                        type="checkbox"
                        checked={extra.selected}
                        onChange={() =>
                          setSelectedExtras((prev) =>
                            prev.map((e, i) => (i === index ? { ...e, selected: !e.selected } : e)),
                          )
                        }
                        className="h-4 w-4 rounded border-border text-primary"
                      />
                      <span className="flex-1 text-sm">{extra.name}</span>
                      <span className="text-xs text-muted-foreground">
                        {formatOyaEatAmount(parseFloat(extra.price) || 0)}
                      </span>
                    </label>
                    {extra.selected && (
                      <div className="mt-2 flex items-center justify-end gap-2 border-t border-border pt-2">
                        <button
                          aria-label="Decrease quantity"
                          type="button"
                          onClick={() =>
                            setSelectedExtras((prev) =>
                              prev.map((e, i) =>
                                i === index ? { ...e, quantity: Math.max(1, e.quantity - 1) } : e,
                              ),
                            )
                          }
                          className="rounded-lg bg-background p-1.5 hairline"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <span className="w-8 text-center text-sm font-bold">{extra.quantity}</span>
                        <button
                          aria-label="Increase quantity"
                          type="button"
                          onClick={() =>
                            setSelectedExtras((prev) =>
                              prev.map((e, i) =>
                                i === index ? { ...e, quantity: e.quantity + 1 } : e,
                              ),
                            )
                          }
                          className="rounded-lg bg-background p-1.5 hairline"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-between border-t border-border pt-3 text-sm">
            <span className="text-muted-foreground">Total</span>
            <span className="font-bold text-primary">{formatOyaEatAmount(totalAmount)}</span>
          </div>

          <div className="flex gap-3 pb-2">
            <Button variant="outline" className="flex-1" onClick={onClose}>
              Cancel
            </Button>
            <Button
              className="flex-1"
              onClick={() => {
                onConfirm({ extras: selectedExtras, complements: selectedComplements });
                onClose();
              }}
            >
              <CheckCircle className="h-4 w-4" />
              Add to cart
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
