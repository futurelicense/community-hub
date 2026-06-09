import QRCode from "qrcode";

export type VisitorPassInput = {
  guestName: string;
  code: string;
  estateName: string;
  hostUnit: string;
  validFrom: string;
  validTo: string;
  vehicle?: string | null;
  brandName?: string;
};

const W = 420;
const H = 720;
const DARK_GREEN = "#1a3d2e";
const LIME = "#c8e650";
const LIME_SOFT = "#e8f5c4";

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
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
  const time = d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: true }).toUpperCase();
  const date = d.toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" });
  return `${time} ${date}`;
}

export async function renderVisitorPassImage(input: VisitorPassInput): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas not supported");

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, H);

  // Code header card
  roundRect(ctx, 24, 24, W - 48, 120, 16);
  ctx.fillStyle = DARK_GREEN;
  ctx.fill();

  ctx.fillStyle = "#ffffff";
  ctx.font = "500 15px Inter, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Your Visitor's Code is", W / 2, 58);

  ctx.fillStyle = LIME;
  ctx.font = "700 44px ui-monospace, monospace";
  ctx.fillText(input.code, W / 2, 108);
  ctx.textAlign = "left";

  // Guest name
  ctx.fillStyle = "#111111";
  ctx.font = "600 20px Inter, system-ui, sans-serif";
  ctx.fillText(input.guestName, 28, 175);

  // Validity & house details
  ctx.fillStyle = "#333333";
  ctx.font = "14px Inter, system-ui, sans-serif";
  let y = 210;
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

  // QR + callout
  const qrDataUrl = await QRCode.toDataURL(input.code, {
    width: 200,
    margin: 1,
    errorCorrectionLevel: "H",
    color: { dark: "#000000", light: "#ffffff" },
  });
  const qrImg = await loadImage(qrDataUrl);
  const qrY = y + 8;
  ctx.strokeStyle = "#dddddd";
  ctx.lineWidth = 1;
  ctx.strokeRect(28, qrY, 148, 148);
  ctx.drawImage(qrImg, 36, qrY + 8, 132, 132);

  roundRect(ctx, 188, qrY + 20, W - 216, 108, 12);
  ctx.fillStyle = LIME_SOFT;
  ctx.fill();
  ctx.fillStyle = DARK_GREEN;
  ctx.font = "600 13px Inter, system-ui, sans-serif";
  wrapLines(ctx, "Scan the QR-Code for quicker access", 200, qrY + 48, W - 232, 18);

  // Brand footer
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
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Failed to create image"))), "image/png");
  });
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lh: number) {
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
