import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import QRCode from "qrcode";

/** Isolated acceptance harness: uses the real component and never contacts Supabase. */
export async function startScannerHarness() {
  const root = fileURLToPath(new URL("../", import.meta.url));
  const bundle = await build({
    stdin: {
      contents: `
        import React, {useState} from 'react';
        import {createRoot} from 'react-dom/client';
        import {HardwareScannerPanel} from './src/components/HardwareScannerPanel';
        window.scannerReview = {calls: [], delay: 150, deny: false, throwNext: false};
        function App() {
          const [verifying, setVerifying] = useState(false);
          const [result, setResult] = useState(null);
          const [other, setOther] = useState('');
          async function verify(code) {
            window.scannerReview.calls.push(code);
            setResult(null);
            setVerifying(true);
            try {
              await new Promise(resolve => setTimeout(resolve, window.scannerReview.delay));
              if (window.scannerReview.throwNext) {
                window.scannerReview.throwNext = false;
                throw Error('Simulated network failure');
              }
              setResult({status: window.scannerReview.deny ? 'denied' : 'ok', code});
            } finally { setVerifying(false); }
          }
          return <main>
            <h1>Hardware scanner acceptance test</h1>
            <p>Isolated input test. No gate access is granted and no estate records are changed.</p>
            <img src="/test-qr.png" width="200" alt="Test QR MV2345"/>
            <HardwareScannerPanel verifying={verifying} result={result} onVerify={verify}/>
            <p data-testid="result">{result ? result.status + ': ' + result.code : 'No completed result'}</p>
            <label>Other field <input aria-label="Other field" value={other} onChange={event => setOther(event.target.value)}/></label>
            <button onClick={() => document.querySelector('dialog').showModal()}>Open test dialog</button>
            <dialog><input aria-label="Dialog field"/><button onClick={() => document.querySelector('dialog').close()}>Close dialog</button></dialog>
          </main>;
        }
        createRoot(document.getElementById('root')).render(<App/>);
      `,
      resolveDir: root,
      loader: "tsx",
    },
    bundle: true,
    write: false,
    platform: "browser",
    format: "esm",
    tsconfig: `${root}/tsconfig.json`,
    define: { "process.env.NODE_ENV": '"production"' },
  });
  const js = bundle.outputFiles[0].contents;
  const qr = await QRCode.toBuffer("MV2345", { width: 300, margin: 4 });
  const html =
    '<!doctype html><html><meta charset="utf-8"><title>Scanner acceptance</title><style>body{font:18px system-ui;max-width:850px;margin:25px auto}input,button{font:inherit;padding:10px;margin:6px}svg{height:24px;width:24px}</style><div id="root"></div><script type="module" src="/app.js"></script></html>';
  const server = createServer((request, response) => {
    const resource =
      request.url === "/"
        ? ["text/html", html]
        : request.url === "/app.js"
          ? ["text/javascript", js]
          : request.url === "/test-qr.png"
            ? ["image/png", qr]
            : null;
    if (!resource) {
      response.writeHead(404);
      response.end();
      return;
    }
    response.writeHead(200, { "Content-Type": resource[0], "Cache-Control": "no-store" });
    response.end(resource[1]);
  });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  return {
    url: `http://127.0.0.1:${server.address().port}`,
    close: () =>
      new Promise((resolve) => {
        server.closeAllConnections();
        server.close(resolve);
      }),
  };
}
