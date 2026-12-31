import QRCode from "qrcode";

export type RiderStickerInput = {
  estateName: string;
  tagNumber: string;
  riderName: string;
  bikePlate: string;
  stickerCode: string;
  expiresOn: string;
  brandName?: string;
};

const W = 420;
const H = 640;
const INK = "#14213d";
const AMBER = "#f5b700";
const AMBER_SOFT = "#fff3c4";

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

/** Printable sticker for a registered bike rider: big tag number for guards, QR for the scanner. */
export async function renderRiderStickerImage(input: RiderStickerInput): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas not supported");

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, H);

  roundRect(ctx, 24, 24, W - 48, 150, 16);
  ctx.fillStyle = INK;
  ctx.fill();
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.font = "500 14px Inter, system-ui, sans-serif";
  ctx.fillText("Registered bike rider", W / 2, 54);
  ctx.fillStyle = AMBER;
  ctx.font = "800 64px ui-monospace, monospace";
  ctx.fillText(input.tagNumber, W / 2, 124);
  ctx.fillStyle = "#cbd5e1";
  ctx.font = "13px Inter, system-ui, sans-serif";
  ctx.fillText(input.estateName, W / 2, 156);

  ctx.textAlign = "left";
  ctx.fillStyle = "#111111";
  ctx.font = "600 18px Inter, system-ui, sans-serif";
  ctx.fillText(input.riderName, 28, 210);
  ctx.fillStyle = "#666666";
  ctx.font = "14px Inter, system-ui, sans-serif";
  ctx.fillText("Bike plate:", 28, 240);
  ctx.fillStyle = "#111111";
  ctx.font = "700 22px ui-monospace, monospace";
  ctx.fillText(input.bikePlate.toUpperCase(), 28, 268);

  const qrDataUrl = await QRCode.toDataURL(input.stickerCode, {
    width: 220,
    margin: 1,
    errorCorrectionLevel: "H",
    color: { dark: "#000000", light: "#ffffff" },
  });
  const qrImg = await loadImage(qrDataUrl);
  const qrY = 292;
  ctx.strokeStyle = "#dddddd";
  ctx.strokeRect(28, qrY, 168, 168);
  ctx.drawImage(qrImg, 36, qrY + 8, 152, 152);

  roundRect(ctx, 208, qrY + 20, W - 236, 128, 12);
  ctx.fillStyle = AMBER_SOFT;
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.font = "600 12px Inter, system-ui, sans-serif";
  ctx.fillText("Scan at the gate,", 220, qrY + 46);
  ctx.fillText("in and out.", 220, qrY + 64);
  ctx.font = "12px Inter, system-ui, sans-serif";
  ctx.fillText("Entry needs a", 220, qrY + 92);
  ctx.fillText("resident's approval.", 220, qrY + 110);
  ctx.font = "700 16px ui-monospace, monospace";
  ctx.fillText(input.stickerCode, 220, qrY + 136);

  ctx.textAlign = "center";
  ctx.fillStyle = "#444444";
  ctx.font = "13px Inter, system-ui, sans-serif";
  ctx.fillText(`Valid until ${input.expiresOn}`, W / 2, qrY + 200);

  const brand = input.brandName ?? "MyVila";
  ctx.fillStyle = "#888888";
  ctx.font = "10px Inter, system-ui, sans-serif";
  ctx.fillText(`Issued by ${brand} · ${input.estateName}`, W / 2, H - 24);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Failed to create image"))),
      "image/png",
    );
  });
}
