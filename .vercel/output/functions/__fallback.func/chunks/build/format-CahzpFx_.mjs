function formatNaira(n) {
  const sign = n < 0 ? "-" : "";
  return sign + "₦" + Math.abs(n).toLocaleString("en-NG", { maximumFractionDigits: 0 });
}
function timeAgo(ts) {
  const ms = typeof ts === "string" ? new Date(ts).getTime() : ts;
  const diff = Math.floor((Date.now() - ms) / 1e3);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}
function genCode(len = 6) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: len }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
}
function slugify(name) {
  return name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
export {
  formatNaira as f,
  genCode as g,
  slugify as s,
  timeAgo as t
};
