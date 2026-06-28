import { ShoppingCart, Zap, Coins } from "lucide-react";
import { formatOyaEatAmount } from "@/lib/oyadrop-format";

type Props = {
  itemCount: number;
  totalAmount: number;
  xpToEarn: number;
  coinsToEarn: number;
  onCheckout: () => void;
  insufficientBalance?: boolean;
  loading?: boolean;
};

export function OyaEatStickyCart({
  itemCount,
  totalAmount,
  xpToEarn,
  coinsToEarn,
  onCheckout,
  insufficientBalance,
  loading,
}: Props) {
  if (itemCount === 0) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-cyan-500/20 bg-gradient-to-t from-[#0A0E1A] via-[#0F1520] to-transparent p-4 backdrop-blur-xl">
      <div className="mx-auto flex max-w-3xl items-center gap-3">
        <div className="flex flex-1 items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/20">
            <ShoppingCart className="h-5 w-5 text-cyan-400" />
          </div>
          <div>
            <p className="text-xs text-gray-400">{itemCount} items</p>
            <p className="text-lg font-bold text-white">{formatOyaEatAmount(totalAmount)}</p>
          </div>
        </div>
        <div className="hidden gap-2 sm:flex">
          <div className="flex items-center gap-1 rounded-lg bg-yellow-500/20 px-2 py-1">
            <Zap className="h-3 w-3 fill-yellow-400 text-yellow-400" />
            <span className="text-xs font-bold text-yellow-400">+{xpToEarn}</span>
          </div>
          <div className="flex items-center gap-1 rounded-lg bg-amber-500/20 px-2 py-1">
            <Coins className="h-3 w-3 text-amber-400" />
            <span className="text-xs font-bold text-amber-400">+{coinsToEarn}</span>
          </div>
        </div>
        <button
          type="button"
          onClick={onCheckout}
          disabled={loading}
          className={`rounded-xl px-4 py-3 text-sm font-bold text-white shadow-lg ${
            insufficientBalance
              ? "border border-red-500/50 bg-red-600/70"
              : "bg-gradient-to-r from-cyan-500 to-teal-500 shadow-cyan-500/30"
          } disabled:opacity-50`}
        >
          {loading ? "Loading…" : "Review order"}
        </button>
      </div>
    </div>
  );
}
