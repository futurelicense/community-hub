export type DayOfWeek =
  | "monday"
  | "tuesday"
  | "wednesday"
  | "thursday"
  | "friday"
  | "saturday"
  | "sunday";

export interface DayHours {
  open: string;
  close: string;
  isOpen: boolean;
}

export type BusinessHoursMap = Partial<Record<DayOfWeek, DayHours>>;

export const DAYS_ORDER: DayOfWeek[] = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
];

function timeToMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

function getCurrentLocalTime(timezoneOffsetHours = 1): { day: number; minutes: number } {
  const now = new Date();
  const utcMinutes = now.getUTCHours() * 60 + now.getUTCMinutes();
  const localMinutes = utcMinutes + timezoneOffsetHours * 60;
  const day = ((now.getUTCDay() + 6) % 7) + 1;
  const normalizedMinutes = ((localMinutes % 1440) + 1440) % 1440;
  return { day, minutes: normalizedMinutes };
}

export function parseBusinessHours(json: string | null | undefined): BusinessHoursMap | null {
  if (!json || typeof json !== "string") return null;
  try {
    const parsed = JSON.parse(json);
    return typeof parsed === "object" && parsed !== null ? parsed : null;
  } catch {
    return null;
  }
}

export function isShopOpenNow(
  businessHoursJson: string | null | undefined,
  isActive = true,
): boolean {
  if (!isActive) return false;
  const hours = parseBusinessHours(businessHoursJson);
  if (!hours || Object.keys(hours).length === 0) return true;

  const { day, minutes } = getCurrentLocalTime();
  const dayKey = DAYS_ORDER[day - 1];
  const dayConfig = hours[dayKey];
  if (!dayConfig?.isOpen || !dayConfig.open || !dayConfig.close) return false;

  const openMins = timeToMinutes(dayConfig.open);
  const closeMins = timeToMinutes(dayConfig.close);
  if (closeMins > openMins) return minutes >= openMins && minutes < closeMins;
  return minutes >= openMins || minutes < closeMins;
}
