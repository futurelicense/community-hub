export const queryKeys = {
  membership: ["membership"] as const,
  visitors: (estateId: string) => ["visitors", estateId] as const,
  entries: (estateId: string) => ["entries", estateId] as const,
  wallet: (memberId: string) => ["wallet", memberId] as const,
  levies: (estateId: string) => ["levies", estateId] as const,
  levyPayments: (memberId: string) => ["levy-payments", memberId] as const,
  products: ["products"] as const,
  cart: (memberId: string) => ["cart", memberId] as const,
  artisans: (estateId: string) => ["artisans", estateId] as const,
  bookings: (memberId: string) => ["bookings", memberId] as const,
};
