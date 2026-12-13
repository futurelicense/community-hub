import QRCode from "qrcode";

export type VisitorPassInput = {
  guestName: string;
  entryCode: string;
  exitCode: string;
  estateName: string;
  hostUnit: string;
  validFrom: string;
  validTo: string;
  vehicle?: string | null;
  brandName?: string;
};

const W = 420;
const H = 880;
const DARK_GREEN = "#1a3d2e";
const DARK_GRAY = "#2a2a2a";
const LIME = "#c8e650";
const GOLD = "#f5d76e";
const LIME_SOFT = "#e8f5c4";

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function formatPassDate(isoOrLocal: string): string {
  const d = new Date(isoOrLocal);
  if (Number.isNaN(d.getTime())) return isoOrLocal;
  const time = d
    .toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: true })
    .toUpperCase();
  const date = d.toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" });
  return `${time} ${date}`;
}

async function drawCodeBlock(
  ctx: CanvasRenderingContext2D,
  opts: {
    x: number;
    y: number;
    w: number;
    headerBg: string;
    codeColor: string;
    title: string;
    code: string;
    subtitle: string;
  },
) {
  const { x, y, w, headerBg, codeColor, title, code, subtitle } = opts;
  const headerH = 88;
  const qrSize = 120;
  const blockH = headerH + qrSize + 36;

  roundRect(ctx, x, y, w, blockH, 14);
  ctx.save();
  ctx.clip();

  ctx.fillStyle = headerBg;
  ctx.fillRect(x, y, w, headerH);

  ctx.fillStyle = "#ffffff";
  ctx.font = "600 12px Inter, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(title, x + w / 2, y + 28);

  ctx.fillStyle = codeColor;
  ctx.font = "700 32px ui-monospace, monospace";
  ctx.fillText(code, x + w / 2, y + 62);

  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.font = "10px Inter, system-ui, sans-serif";
  ctx.fillText(subtitle, x + w / 2, y + 80);

  const qrDataUrl = await QRCode.toDataURL(code, {
    width: 200,
    margin: 1,
    errorCorrectionLevel: "H",
    color: { dark: "#000000", light: "#ffffff" },
  });
  const qrImg = await loadImage(qrDataUrl);
  const qrX = x + (w - qrSize) / 2;
  const qrY = y + headerH + 8;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(qrX - 4, qrY - 4, qrSize + 8, qrSize + 8);
  ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);

  ctx.restore();
  ctx.textAlign = "left";
}

export async function renderVisitorPassImage(input: VisitorPassInput): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas not supported");

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, H);

  const gap = 12;
  const colW = (W - 48 - gap) / 2;

  await drawCodeBlock(ctx, {
    x: 24,
    y: 24,
    w: colW,
    headerBg: DARK_GREEN,
    codeColor: LIME,
    title: "ENTRY",
    code: input.entryCode,
    subtitle: "Single use · scan to enter",
  });

  await drawCodeBlock(ctx, {
    x: 24 + colW + gap,
    y: 24,
    w: colW,
    headerBg: DARK_GRAY,
    codeColor: GOLD,
    title: "EXIT",
    code: input.exitCode,
    subtitle: "Single use · scan to leave",
  });

  let y = 200;

  ctx.fillStyle = "#111111";
  ctx.font = "600 20px Inter, system-ui, sans-serif";
  ctx.fillText(input.guestName, 28, y);

  ctx.fillStyle = "#333333";
  ctx.font = "14px Inter, system-ui, sans-serif";
  y += 35;
  const lines: [string, string][] = [
    ["Valid from:", formatPassDate(input.validFrom)],
    ["Until:", formatPassDate(input.validTo)],
    ["House details:", `${input.estateName}, ${input.hostUnit}`],
  ];
  if (input.vehicle?.trim()) {
    lines.push(["Vehicle:", input.vehicle.trim().toUpperCase()]);
  }
  for (const [label, value] of lines) {
    ctx.fillStyle = "#666666";
    ctx.fillText(label, 28, y);
    ctx.fillStyle = "#111111";
    ctx.font = "600 14px Inter, system-ui, sans-serif";
    ctx.fillText(value, 28, y + 18);
    ctx.font = "14px Inter, system-ui, sans-serif";
    y += 44;
  }

  roundRect(ctx, 28, y + 4, W - 56, 52, 12);
  ctx.fillStyle = LIME_SOFT;
  ctx.fill();
  ctx.fillStyle = DARK_GREEN;
  ctx.font = "600 12px Inter, system-ui, sans-serif";
  wrapLines(
    ctx,
    "Entry code for arrival. Exit code when leaving. Each works once — pass invalid after exit.",
    40,
    y + 24,
    W - 72,
    16,
  );

  const brand = input.brandName ?? "MyVila";
  ctx.fillStyle = "#111111";
  ctx.font = "700 28px Inter, system-ui, sans-serif";
  ctx.fillText(brand, 28, H - 120);
  ctx.font = "600 14px Inter, system-ui, sans-serif";
  ctx.fillText("Empowering exceptional communities", 28, H - 92);

  const tags = ["Access Control", "Gate QR", "Levies", "Governance"];
  let tx = 28;
  const tagY = H - 68;
  ctx.font = "10px Inter, system-ui, sans-serif";
  for (const tag of tags) {
    const tw = ctx.measureText(tag).width + 16;
    roundRect(ctx, tx, tagY, tw, 22, 6);
    ctx.fillStyle = LIME_SOFT;
    ctx.fill();
    ctx.fillStyle = DARK_GREEN;
    ctx.fillText(tag, tx + 8, tagY + 14);
    tx += tw + 6;
  }

  ctx.fillStyle = "#888888";
  ctx.font = "10px Inter, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`Powered by ${brand}`, W / 2, H - 24);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Failed to create image"))),
      "image/png",
    );
  });
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxW: number,
  lh: number,
) {
  const words = text.split(" ");
  let line = "";
  let cy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, cy);
      line = word;
      cy += lh;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, cy);
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}
