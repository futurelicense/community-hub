import { test } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { create, act } from "react-test-renderer";
import { loadTs } from "./load-ts.mjs";
const qr = loadTs("../src/lib/visitor-qr.ts");
const { toLocalInput } = loadTs("../src/lib/local-date-input.ts");
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

test("codes support legacy digits and explicit QR payloads without guessing", () => {
  for (const [raw, expected] of [
    ["a01io9", "A01IO9"],
    [" AB-CD 23 ", "ABCD23"],
    ['{"code":"ab0123"}', "AB0123"],
    ["MYVILA: ABC234", "ABC234"],
    ["Entry code: A01IO9", "A01IO9"],
    ["Exit: DEF456", "DEF456"],
    ["https://myvila.example/pass?code=A01IO9", "A01IO9"],
    ["ENTRY-PREVIEW", null],
    ["random ABC234 trailing", null],
    ['{"entryCode":"ABC234","exitCode":"DEF567"}', null],
    ["https://myvila.example/ABC234", null],
    ["https://myvila.example/?code=ABC234&code=DEF567", null],
    ["ABC234DEF", null],
    ["", null],
  ])
    assert.equal(qr.parseVisitorQrPayload(raw), expected, raw);
});

test("invite defaults preserve local time in Lagos and New York, including DST", () => {
  const previous = process.env.TZ;
  try {
    for (const zone of ["Africa/Lagos", "America/New_York", "Asia/Kolkata"]) {
      process.env.TZ = zone;
      for (const iso of ["2026-12-16T14:21:00Z", "2026-06-16T14:21:00Z"]) {
        const now = new Date(iso);
        assert.equal(new Date(toLocalInput(now)).getTime(), now.getTime());
      }
    }
  } finally {
    if (previous === undefined) delete process.env.TZ;
    else process.env.TZ = previous;
  }
});

test("manual correction preserves positions and paste extracts the labelled code", async () => {
  const { CodeDigits } = loadTs("../src/components/GateScannerPanel.tsx", {
    "@/lib/visitor-qr": qr,
    "@/components/QrScanner": { QrScanner: () => null },
    "@/components/HardwareScannerPanel": { HardwareScannerPanel: () => null },
    "@/components/AppShell": { Button: "button", Input: "input" },
  });
  let value = "ABC234";
  let renderer;
  const props = () => ({
    value,
    onChange: (next) => {
      value = next;
    },
    onSubmit() {},
  });
  await act(async () => {
    renderer = create(React.createElement(CodeDigits, props()));
  });
  await act(async () => {
    renderer.root.findAllByType("input")[2].props.onChange({ target: { value: "" } });
  });
  assert.equal(value, "AB 234");
  await act(async () => {
    renderer.update(React.createElement(CodeDigits, props()));
  });
  assert.equal(renderer.root.findAllByType("input")[3].props.value, "2");
  await act(async () => {
    renderer.root.findAllByType("input")[2].props.onChange({ target: { value: "0" } });
  });
  assert.equal(value, "AB0234");
  await act(async () => {
    renderer.root.findByType("div").props.onPaste({
      preventDefault() {},
      clipboardData: { getData: () => "Entry code: A01IO9" },
    });
  });
  assert.equal(value, "A01IO9");
  await act(async () => renderer.unmount());
});

test("resident can reopen the original pass from Your invites", async () => {
  const visitor = {
    id: "pass-1",
    name: "Guest",
    code: "A01IO9",
    exit_code: "B10OI8",
    host_unit: "A1",
    status: "pending",
    valid_from: "2026-12-16T10:00:00Z",
    valid_to: "2026-12-16T16:00:00Z",
    created_at: "2026-12-16T09:00:00Z",
  };
  const { Route } = loadTs("../src/routes/app.visitors.index.tsx", {
    "@tanstack/react-router": { createFileRoute: () => (options) => options, Link: "a" },
    "@/components/AppShell": { AppShell: "main", Button: "button", Badge: "span" },
    "@/components/resident/MobileCard": {
      MobileCard: ({ onClick, children }) => React.createElement("button", { onClick }, children),
      SectionTitle: "h2",
    },
    "@/components/Modal": {
      Modal: ({ open, children, onOpenChange }) =>
        open
          ? React.createElement("dialog", { onClose: () => onOpenChange(false) }, children)
          : null,
    },
    "@/components/resident/GatePassPreview": {
      GatePassPreview: (props) => React.createElement("saved-pass", props),
    },
    "@/lib/visitor-pass-image": {},
    "@/lib/share": {},
    "@/lib/guards": {},
    "@/lib/format": { timeAgo: () => "Just now" },
    "@/hooks/useVisitors": { useVisitors: () => ({ data: [visitor] }) },
    "@/contexts/AuthContext": { useAuth: () => ({ role: "resident", estate: { name: "Estate" } }) },
  });
  let view;
  await act(async () => {
    view = create(React.createElement(Route.component));
  });
  assert.equal(view.root.findAllByType("saved-pass").length, 0);
  await act(async () => {
    view.root
      .findAllByType("button")
      .find((b) => b.props.onClick)
      ?.props.onClick();
  });
  const pass = view.root.findByType("saved-pass").props;
  assert.equal(pass.entryCode, visitor.code);
  assert.equal(pass.exitCode, visitor.exit_code);
  assert.equal(pass.validFrom, visitor.valid_from);
  assert.equal(pass.validTo, visitor.valid_to);
  await act(async () => view.root.findByType("dialog").props.onClose());
  assert.equal(view.root.findAllByType("saved-pass").length, 0);
  await act(async () => view.unmount());
});

test("camera keeps a held QR from resubmitting after verification", async () => {
  let decode;
  const codes = [];
  class Scanner {
    static async getCameras() {
      return [];
    }
    async start(_camera, _options, callback) {
      decode = callback;
    }
    async stop() {}
    clear() {}
  }
  const { QrScanner } = loadTs("../src/components/QrScanner.tsx", {
    "@/lib/visitor-qr": qr,
    "html5-qrcode": { Html5Qrcode: Scanner, Html5QrcodeSupportedFormats: { QR_CODE: 0 } },
  });
  let view;
  const props = { onCode: (code) => codes.push(code) };
  await act(async () => {
    view = create(React.createElement(QrScanner, props));
  });
  await act(async () => decode("ABC234"));
  await act(async () => view.update(React.createElement(QrScanner, { ...props, paused: true })));
  await act(async () => view.update(React.createElement(QrScanner, props)));
  await act(async () => decode("ABC234"));
  assert.deepEqual(codes, ["ABC234"]);
  await act(async () => decode("DEF567"));
  assert.deepEqual(codes, ["ABC234", "DEF567"]);
  await act(async () => view.update(React.createElement(QrScanner, { ...props, resetKey: 1 })));
  await act(async () => decode("DEF567"));
  assert.deepEqual(codes, ["ABC234", "DEF567", "DEF567"]);
  await act(async () => view.unmount());
});
