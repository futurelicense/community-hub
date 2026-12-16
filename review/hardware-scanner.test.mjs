import { test } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { act, create } from "react-test-renderer";
import { loadTs } from "./load-ts.mjs";
const qr = loadTs("../src/lib/visitor-qr.ts");
const hardware = loadTs("../src/lib/hardware-scanner.ts", { "@/lib/visitor-qr": qr });
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

test("scanner frames accept full gate payloads and never a valid prefix of a longer barcode", () => {
  for (const [raw, expected] of [
    ["MV2345\r\n", "MV2345"],
    ["a01io9", "A01IO9"],
    ['{"code":"MV2345"}', "MV2345"],
    ["MYVILA:MV2345", "MV2345"],
    ["MV2345EXTRA", null],
    ["]Q3MV2345", null],
    ["MV2345\nOTHER", null],
    ["", null],
    ["x".repeat(2049), null],
  ])
    assert.equal(hardware.parseHardwareScan(raw), expected, raw);
});

test("hardware tab uses the existing gate verification callback and leaves camera/manual available", async () => {
  let props;
  const callback = () => {};
  const { GateScannerPanel } = loadTs("../src/components/GateScannerPanel.tsx", {
    "@/lib/visitor-qr": qr,
    "@/components/HardwareScannerPanel": {
      HardwareScannerPanel: (p) => {
        props = p;
        return React.createElement("scanner-input");
      },
    },
    "@/components/QrScanner": { QrScanner: () => React.createElement("camera-input") },
    "@/components/AppShell": { Button: "button", Input: "input" },
  });
  let view;
  await act(async () => {
    view = create(
      React.createElement(GateScannerPanel, {
        estate: null,
        result: null,
        onScan: callback,
        onVerifyManual: callback,
      }),
    );
  });
  const button = (label) =>
    view.root
      .findAllByType("button")
      .find(
        (b) =>
          b.findAllByType("svg").length >= 0 &&
          b.children.some((c) => typeof c === "string" && c.trim() === label),
      );
  await act(async () => button("Hardware scanner").props.onClick());
  assert.equal(props.onVerify, callback);
  assert.equal(view.root.findAllByType("camera-input").length, 0);
  await act(async () => button("Manual code").props.onClick());
  assert.equal(view.root.findAllByType("scanner-input").length, 0);
  assert.equal(view.root.findAllByType("input").length, 7);
  await act(async () => view.unmount());
});

test("dismissing a result releases the camera cooldown immediately", async () => {
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  globalThis.window = { setTimeout: () => 1, clearTimeout: () => {} };
  let paused;
  const { GateScannerPanel } = loadTs("../src/components/GateScannerPanel.tsx", {
    "@/lib/visitor-qr": qr,
    "@/components/HardwareScannerPanel": { HardwareScannerPanel: () => null },
    "@/components/QrScanner": {
      QrScanner: (props) => {
        paused = props.paused;
        return null;
      },
    },
    "@/components/AppShell": { Button: "button", Input: "input" },
  });
  let view;
  const props = { estate: null, onScan() {}, onVerifyManual() {} };
  try {
    await act(async () => {
      view = create(
        React.createElement(GateScannerPanel, {
          ...props,
          result: { status: "ok", message: "Approved" },
        }),
      );
    });
    assert.equal(paused, true);
    await act(async () =>
      view.update(React.createElement(GateScannerPanel, { ...props, result: null })),
    );
    assert.equal(paused, false);
  } finally {
    if (view) await act(async () => view.unmount());
    if (originalWindow) Object.defineProperty(globalThis, "window", originalWindow);
    else delete globalThis.window;
  }
});
