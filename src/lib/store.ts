// Lightweight localStorage-backed demo store. Replace with Lovable Cloud later.
import { useEffect, useState } from "react";

export type Visitor = {
  id: string;
  name: string;
  phone: string;
  vehicle?: string;
  validFrom: string;
  validTo: string;
  code: string;
  status: "pending" | "arrived" | "exited";
  createdAt: number;
  hostUnit: string;
};

export type EntryLog = {
  id: string;
  who: string;
  type: "visitor" | "delivery" | "artisan" | "resident";
  unit: string;
  at: number;
  direction: "in" | "out";
  code?: string;
};

export type Transaction = {
  id: string;
  label: string;
  amount: number; // negative = debit
  kind: "levy" | "topup" | "marketplace" | "artisan" | "delivery";
  at: number;
};

export type CartItem = { id: string; name: string; price: number; qty: number; vendor: string };

export type Booking = {
  id: string;
  artisanId: string;
  artisanName: string;
  category: string;
  description: string;
  scheduledFor: string;
  status: "pending" | "accepted" | "in_progress" | "completed";
  createdAt: number;
};

type Store = {
  visitors: Visitor[];
  entries: EntryLog[];
  wallet: { balance: number; transactions: Transaction[] };
  cart: CartItem[];
  bookings: Booking[];
  estateProfile: Record<string, unknown> | null;
  residentProfile: Record<string, unknown> | null;
};

const DEFAULT: Store = {
  visitors: [],
  entries: [
    { id: "seed-1", who: "Adaeze J.", type: "visitor", unit: "Block C · 14B", at: Date.now() - 1000 * 60 * 22, direction: "in" },
    { id: "seed-2", who: "MarketGo Rider #284", type: "delivery", unit: "Unit 7A", at: Date.now() - 1000 * 60 * 41, direction: "in" },
    { id: "seed-3", who: "Tunde O. (AC repair)", type: "artisan", unit: "Unit 14B", at: Date.now() - 1000 * 60 * 60 * 2, direction: "out" },
  ],
  wallet: {
    balance: 84500,
    transactions: [
      { id: "t1", label: "Wallet top-up", amount: 50000, kind: "topup", at: Date.now() - 1000 * 60 * 60 * 24 * 2 },
      { id: "t2", label: "March service charge", amount: -25000, kind: "levy", at: Date.now() - 1000 * 60 * 60 * 24 * 5 },
      { id: "t3", label: "Marketplace · Groceries", amount: -8400, kind: "marketplace", at: Date.now() - 1000 * 60 * 60 * 24 * 1 },
    ],
  },
  cart: [],
  bookings: [],
  estateProfile: null,
  residentProfile: null,
};

const KEY = "thumbit-demo-store-v1";

function read(): Store {
  if (typeof window === "undefined") return DEFAULT;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT;
    return { ...DEFAULT, ...JSON.parse(raw) };
  } catch {
    return DEFAULT;
  }
}

function write(s: Store) {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEY, JSON.stringify(s));
  window.dispatchEvent(new Event("thumbit:store"));
}

export function useStore() {
  const [store, setStore] = useState<Store>(DEFAULT);

  useEffect(() => {
    setStore(read());
    const handler = () => setStore(read());
    window.addEventListener("thumbit:store", handler);
    window.addEventListener("storage", handler);
    return () => {
      window.removeEventListener("thumbit:store", handler);
      window.removeEventListener("storage", handler);
    };
  }, []);

  const update = (fn: (s: Store) => Store) => {
    const next = fn(read());
    write(next);
    setStore(next);
  };

  return { store, update };
}

export function formatNaira(n: number) {
  const sign = n < 0 ? "-" : "";
  return sign + "₦" + Math.abs(n).toLocaleString("en-NG", { maximumFractionDigits: 0 });
}

export function timeAgo(ts: number) {
  const diff = Math.floor((Date.now() - ts) / 1000);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

export function genCode(len = 6) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: len }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
}
