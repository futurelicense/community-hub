import { test } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { create, act } from "react-test-renderer";
import { loadTs } from "./load-ts.mjs";
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const box = ({ children }) => React.createElement("div", null, children);
test("guest validation prevents reversed dates and a created pass cannot be edited or duplicated", async () => {
  let created = 0;
  const { Route } = loadTs("../src/routes/app.visitors.new.tsx", {
    "@tanstack/react-router": {
      createFileRoute: () => (options) => options,
      useNavigate: () => () => {},
    },
    "@/lib/local-date-input": {
      toLocalInput: (d) =>
        new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16),
    },
    "@/components/AppShell": {
      AppShell: box,
      Button: (props) => React.createElement("button", props),
      Input: (props) => React.createElement("input", props),
      Label: box,
      Badge: box,
    },
    "@/components/resident/MobileCard": { MobileCard: box, SectionTitle: box },
    "@/components/resident/GatePassPreview": { GatePassPreview: () => null },
    "@/lib/guards": { requireRole: () => {} },
    "@/hooks/useVisitors": {
      useCreateVisitor: () => ({
        mutateAsync: async () => {
          created++;
          return { code: "123456", exitCode: "654321" };
        },
      }),
    },
    "@/contexts/AuthContext": {
      useAuth: () => ({ membership: { unit_label: "A1" }, estate: { name: "Test estate" } }),
    },
    "@/lib/share": { shareVisitorInvite: async () => {}, downloadBlob: async () => {} },
    "@/lib/visitor-pass-image": { renderVisitorPassImage: async () => new Blob(["pass"]) },
    "@/lib/estate-branding": { parseEstateBranding: () => ({}) },
  });
  let tree;
  await act(async () => {
    tree = create(React.createElement(Route.component));
  });
  const field = (label) =>
    tree.root.findAllByType("input").find((n) => n.props["aria-label"] === label);
  const generate = () =>
    tree.root
      .findAllByType("button")
      .find((n) =>
        React.Children.toArray(n.props.children).some((child) => child === "Generate gate pass"),
      );
  try {
    await act(async () => {
      field("Guest full name").props.onChange({ target: { value: "Ada" } });
    });
    await act(async () => {
      field("Guest phone number").props.onChange({ target: { value: "+2348012345678" } });
    });
    assert.equal(generate().props.disabled, false);
    const validEnd = field("Pass expiry time").props.value;
    await act(async () =>
      field("Pass expiry time").props.onChange({ target: { value: "2020-01-01T12:00" } }),
    );
    assert.equal(generate().props.disabled, true);
    await act(async () =>
      field("Pass expiry time").props.onChange({ target: { value: validEnd } }),
    );
    await act(async () => generate().props.onClick());
    assert.equal(created, 1);
    assert.equal(tree.root.findAllByType("input").length, 0);
    assert.equal(generate(), undefined);
    assert.ok(
      tree.root.findAllByType("button").some((n) => n.props.children === "Done — view my guests"),
    );
  } finally {
    await act(async () => tree.unmount());
  }
});
