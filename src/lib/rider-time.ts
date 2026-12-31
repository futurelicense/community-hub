export function minutesBetween(from: string, to = new Date()) {
  return Math.max(0, Math.round((to.getTime() - new Date(from).getTime()) / 60_000));
}

export function clockTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}
