import { S as reactExports, J as jsxRuntimeExports } from "./server-73-WOzMN.mjs";
import { A as AppShell, C as Card, M as Megaphone, B as Badge, a as Button, L as Label, I as Input } from "./AppShell-C8IX03L8.mjs";
import { t as timeAgo } from "./format-CahzpFx_.mjs";
import { u as useAuth, f as useQuery, d as supabase, i as useQueryClient } from "./router-Cl2LaYqZ.mjs";
import { u as useMutation } from "./useMutation-C5bwjhcQ.mjs";
import { P as Plus } from "./plus-DAZmOqIB.mjs";
import "node:async_hooks";
import "node:stream";
import "node:stream/web";
import "util";
import "crypto";
import "async_hooks";
import "stream";
import "./wrench-CoHNa1B8.mjs";
function useComplaints() {
  const { membership } = useAuth();
  const estateId = membership?.estate_id;
  return useQuery({
    queryKey: ["complaints", estateId ?? ""],
    enabled: Boolean(estateId),
    queryFn: async () => {
      const { data, error } = await supabase.from("complaints").select("*").eq("estate_id", estateId).order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    }
  });
}
function useCreateComplaint() {
  const qc = useQueryClient();
  const { membership } = useAuth();
  return useMutation({
    mutationFn: async (input) => {
      if (!membership) throw new Error("No membership");
      const { error } = await supabase.from("complaints").insert({
        estate_id: membership.estate_id,
        member_id: membership.id,
        title: input.title,
        description: input.description,
        category: input.category ?? "general",
        status: "open"
      });
      if (error) throw error;
    },
    onSuccess: () => {
      if (membership) qc.invalidateQueries({ queryKey: ["complaints", membership.estate_id] });
    }
  });
}
function useUpdateComplaintStatus() {
  const qc = useQueryClient();
  const { membership } = useAuth();
  return useMutation({
    mutationFn: async ({ id, status }) => {
      const { error } = await supabase.from("complaints").update({
        status,
        resolved_at: status === "resolved" ? (/* @__PURE__ */ new Date()).toISOString() : null
      }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      if (membership) qc.invalidateQueries({ queryKey: ["complaints", membership.estate_id] });
    }
  });
}
function ComplaintsPage() {
  const {
    role
  } = useAuth();
  const {
    data: complaints = [],
    isLoading
  } = useComplaints();
  const createComplaint = useCreateComplaint();
  const updateStatus = useUpdateComplaintStatus();
  const [open, setOpen] = reactExports.useState(false);
  const [title, setTitle] = reactExports.useState("");
  const [description, setDescription] = reactExports.useState("");
  const [category, setCategory] = reactExports.useState("general");
  const isManager = role === "manager";
  const submit = async () => {
    await createComplaint.mutateAsync({
      title,
      description,
      category
    });
    setOpen(false);
    setTitle("");
    setDescription("");
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(AppShell, { title: "Complaints", subtitle: isManager ? "Review and resolve resident issues." : "Report issues to estate management.", actions: !isManager ? /* @__PURE__ */ jsxRuntimeExports.jsxs(Button, { onClick: () => setOpen(true), children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(Plus, { className: "h-4 w-4" }),
    " New complaint"
  ] }) : null, children: [
    isLoading ? /* @__PURE__ */ jsxRuntimeExports.jsx(Card, { className: "!p-8 text-center text-sm text-muted-foreground", children: "Loading…" }) : complaints.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { className: "!p-12 text-center", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Megaphone, { className: "mx-auto h-10 w-10 text-gold" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "mt-4 font-display text-2xl", children: "No complaints yet" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-2 text-sm text-muted-foreground", children: isManager ? "Residents can submit complaints from their dashboard." : "Tap New complaint to report an issue." })
    ] }) : /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-3", children: complaints.map((c) => /* @__PURE__ */ jsxRuntimeExports.jsx(Card, { className: "!p-4", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-start gap-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-medium", children: c.title }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { tone: c.status === "resolved" ? "success" : c.status === "in_progress" ? "gold" : "danger", children: c.status.replace("_", " ") })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-1 text-sm text-muted-foreground", children: c.description }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "mt-2 text-xs text-muted-foreground capitalize", children: [
          c.category,
          " · ",
          timeAgo(c.created_at)
        ] })
      ] }),
      isManager && c.status !== "resolved" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap gap-2", children: [
        c.status === "open" && /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "outline", onClick: () => updateStatus.mutate({
          id: c.id,
          status: "in_progress"
        }), children: "In progress" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { onClick: () => updateStatus.mutate({
          id: c.id,
          status: "resolved"
        }), children: "Resolve" })
      ] })
    ] }) }, c.id)) }),
    open && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "fixed inset-0 z-50 grid place-items-center bg-background/70 backdrop-blur-sm p-4", onClick: () => setOpen(false), children: /* @__PURE__ */ jsxRuntimeExports.jsx(Card, { className: "w-full max-w-md", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { onClick: (e) => e.stopPropagation(), children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "font-display text-2xl", children: "New complaint" }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-4 grid gap-4", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { children: "Title" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(Input, { value: title, onChange: (e) => setTitle(e.target.value), placeholder: "Brief summary" })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { children: "Category" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("select", { value: category, onChange: (e) => setCategory(e.target.value), className: "w-full rounded-xl border border-border bg-background/60 px-3 py-2.5 text-sm", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "general", children: "General" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "maintenance", children: "Maintenance" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "security", children: "Security" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "noise", children: "Noise" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "billing", children: "Billing" })
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { children: "Description" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("textarea", { value: description, onChange: (e) => setDescription(e.target.value), rows: 4, className: "w-full rounded-xl border border-border bg-background/60 px-4 py-2.5 text-sm" })
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-5 flex justify-end gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "ghost", onClick: () => setOpen(false), children: "Cancel" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { onClick: submit, disabled: !title.trim() || !description.trim() || createComplaint.isPending, children: "Submit" })
      ] })
    ] }) }) })
  ] });
}
export {
  ComplaintsPage as component
};
