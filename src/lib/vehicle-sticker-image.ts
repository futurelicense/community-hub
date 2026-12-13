import QRCode from "qrcode";

export type VehicleStickerInput = {
  estateName: string;
  residentName: string;
  unitLabel: string;
  vehiclePlate: string;
  stickerCode: string;
  brandName?: string;
};

const W = 420;
const H = 640;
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

export async function renderVehicleStickerImage(input: VehicleStickerInput): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas not supported");

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, H);

  roundRect(ctx, 24, 24, W - 48, 110, 16);
  ctx.fillStyle = DARK_GREEN;
  ctx.fill();

  ctx.fillStyle = "#ffffff";
  ctx.font = "500 14px Inter, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Resident Vehicle Sticker", W / 2, 52);
  ctx.fillStyle = LIME;
  ctx.font = "700 36px ui-monospace, monospace";
  ctx.fillText(input.stickerCode, W / 2, 98);
  ctx.textAlign = "left";

  ctx.fillStyle = "#111111";
  ctx.font = "600 18px Inter, system-ui, sans-serif";
  ctx.fillText(input.residentName, 28, 165);
  ctx.fillStyle = "#444444";
  ctx.font = "14px Inter, system-ui, sans-serif";
  ctx.fillText(input.estateName, 28, 190);
  ctx.fillText(`Unit ${input.unitLabel}`, 28, 212);

  ctx.fillStyle = "#666666";
  ctx.fillText("Vehicle plate:", 28, 248);
  ctx.fillStyle = "#111111";
  ctx.font = "700 22px ui-monospace, monospace";
  ctx.fillText(input.vehiclePlate.toUpperCase(), 28, 276);

  const qrDataUrl = await QRCode.toDataURL(input.stickerCode, {
    width: 200,
    margin: 1,
    errorCorrectionLevel: "H",
    color: { dark: "#000000", light: "#ffffff" },
  });
  const qrImg = await loadImage(qrDataUrl);
  const qrY = 300;
  ctx.strokeStyle = "#dddddd";
  ctx.strokeRect(28, qrY, 148, 148);
  ctx.drawImage(qrImg, 36, qrY + 8, 132, 132);

  roundRect(ctx, 188, qrY + 30, W - 216, 88, 12);
  ctx.fillStyle = LIME_SOFT;
  ctx.fill();
  ctx.fillStyle = DARK_GREEN;
  ctx.font = "600 12px Inter, system-ui, sans-serif";
  ctx.fillText("Scan at gate for", 200, qrY + 55);
  ctx.fillText("resident vehicle entry", 200, qrY + 73);

  const brand = input.brandName ?? "MyVila";
  ctx.fillStyle = "#888888";
  ctx.font = "10px Inter, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`Issued by ${brand} · ${input.estateName}`, W / 2, H - 24);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Failed to create image"))),
      "image/png",
    );
  });
}
