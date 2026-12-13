import { test } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { create, act } from "react-test-renderer";
import { loadTs } from "./load-ts.mjs";
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

test("stopped recording retains its preview until reset and releases resources", async () => {
  const originalNavigator = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  const originalRecorder = globalThis.MediaRecorder;
  const originalCreate = URL.createObjectURL;
  const originalRevoke = URL.revokeObjectURL;
  const revoked = [];
  let stoppedTracks = 0;
  let recorder;
  class Recorder {
    static isTypeSupported() {
      return true;
    }
    state = "inactive";
    constructor() {
      recorder = this;
    }
    start() {
      this.state = "recording";
    }
    stop() {
      this.state = "inactive";
      this.ondataavailable?.({ data: new Blob(["recording"]) });
      this.onstop?.();
    }
    pause() {
      this.state = "paused";
    }
    resume() {
      this.state = "recording";
    }
  }
  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value: {
      mediaDevices: {
        getUserMedia: async () => ({ getTracks: () => [{ stop: () => stoppedTracks++ }] }),
      },
    },
  });
  globalThis.MediaRecorder = Recorder;
  URL.createObjectURL = () => "blob:test-recording";
  URL.revokeObjectURL = (url) => revoked.push(url);
  const { useMeetingRecorder } = loadTs("../src/hooks/useMeetingRecorder.ts");
  let latest, tree;
  function Harness() {
    latest = useMeetingRecorder();
    return null;
  }
  try {
    await act(async () => {
      tree = create(React.createElement(Harness));
    });
    await act(async () => {
      await latest.start();
    });
    assert.equal(latest.status, "recording");
    await act(async () => {
      latest.stop();
    });
    assert.equal(latest.status, "stopped");
    assert.equal(latest.previewUrl, "blob:test-recording");
    assert.ok(latest.previewBlob.size > 0);
    assert.ok(latest.buildFile("meeting").size > 0);
    assert.deepEqual(revoked, []);
    await act(async () => {
      latest.reset();
    });
    assert.equal(latest.previewBlob, null);
    assert.deepEqual(revoked, ["blob:test-recording"]);
    await act(async () => {
      await latest.start();
    });
    await act(async () => {
      tree.unmount();
    });
    assert.equal(recorder.state, "inactive");
    assert.ok(stoppedTracks >= 2);
  } finally {
    if (tree) await act(async () => tree.unmount());
    if (originalNavigator) Object.defineProperty(globalThis, "navigator", originalNavigator);
    globalThis.MediaRecorder = originalRecorder;
    URL.createObjectURL = originalCreate;
    URL.revokeObjectURL = originalRevoke;
  }
});

test("consent is scoped to the account and revocation updates all subscribers", async () => {
  const values = new Map([["myvila_location_consent", "granted"]]);
  const oldWindow = globalThis.window,
    oldStorage = globalThis.localStorage;
  globalThis.window = new EventTarget();
  globalThis.localStorage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
  let user = { id: "first-user" };
  const { useLocationConsent } = loadTs("../src/hooks/useLocationConsent.ts", {
    "@/contexts/AuthContext": { useAuth: () => ({ user }) },
  });
  let settings, beacon, tree;
  function Harness() {
    settings = useLocationConsent();
    beacon = useLocationConsent();
    return null;
  }
  try {
    await act(async () => {
      tree = create(React.createElement(Harness));
    });
    assert.equal(beacon.consent, null, "legacy browser-wide consent is not inherited");
    await act(async () => {
      settings.grant();
    });
    assert.equal(beacon.consent, "granted");
    user = { id: "second-user" };
    await act(async () => {
      tree.update(React.createElement(Harness));
    });
    assert.equal(beacon.consent, null);
    await act(async () => settings.grant());
    await act(async () => settings.deny());
    assert.equal(beacon.consent, "denied");
    user = { id: "first-user" };
    await act(async () => {
      tree.update(React.createElement(Harness));
    });
    assert.equal(beacon.consent, "granted");
  } finally {
    if (tree) await act(async () => tree.unmount());
    globalThis.window = oldWindow;
    globalThis.localStorage = oldStorage;
  }
});
