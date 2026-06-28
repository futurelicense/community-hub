import http from "node:http";
import https from "node:https";
import zlib from "node:zlib";
import { URL } from "node:url";

type UpstreamResponse = {
  status: number;
  body: Buffer;
  contentEncoding?: string;
};

function decodeUpstreamBody(buf: Buffer, contentEncoding?: string): string {
  const plain = buf.toString("utf8").trim();
  // OyaDrop / Cloudflare sometimes labels JSON as br without actually compressing it.
  if (plain.startsWith("{") || plain.startsWith("[")) return plain;

  const enc = contentEncoding?.toLowerCase() ?? "";
  try {
    if (enc.includes("br")) return zlib.brotliDecompressSync(buf).toString("utf8");
    if (enc.includes("gzip")) return zlib.gunzipSync(buf).toString("utf8");
    if (enc.includes("deflate")) return zlib.inflateSync(buf).toString("utf8");
  } catch {
    if (plain) return plain;
    throw new Error("Failed to decode OyaDrop response body");
  }

  return plain;
}

export async function fetchOyaDropUpstream(
  urlString: string,
  init: { method?: string; headers?: Record<string, string>; body?: string },
  timeoutMs = 120_000,
): Promise<UpstreamResponse> {
  const url = new URL(urlString);
  const lib = url.protocol === "https:" ? https : http;

  return new Promise((resolve, reject) => {
    const req = lib.request(
      {
        hostname: url.hostname,
        port: url.port || undefined,
        path: `${url.pathname}${url.search}`,
        method: init.method ?? "GET",
        headers: {
          Accept: "application/json",
          ...init.headers,
        },
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (chunk) => chunks.push(chunk as Buffer));
        res.on("end", () => {
          resolve({
            status: res.statusCode ?? 502,
            body: Buffer.concat(chunks),
            contentEncoding:
              typeof res.headers["content-encoding"] === "string"
                ? res.headers["content-encoding"]
                : undefined,
          });
        });
      },
    );

    const timer = setTimeout(() => {
      req.destroy(new Error(`OyaDrop upstream timeout (${timeoutMs}ms)`));
    }, timeoutMs);

    req.on("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });

    req.on("close", () => clearTimeout(timer));

    if (init.body) req.write(init.body);
    req.end();
  });
}

export function parseOyaDropUpstreamJson(body: Buffer, contentEncoding?: string): unknown {
  const text = decodeUpstreamBody(body, contentEncoding).trim();
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch (err) {
    const message = err instanceof Error ? err.message : "Invalid JSON";
    throw new Error(`${message} — body starts: ${text.slice(0, 120)}`);
  }
}
