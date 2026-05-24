import { S as reactExports, J as jsxRuntimeExports } from "./server-73-WOzMN.mjs";
import { e as useNavigate, u as useAuth, L as Link } from "./router-Cl2LaYqZ.mjs";
import { C as Card, a as Button, L as Label, I as Input } from "./AppShell-C8IX03L8.mjs";
import { K as KeyRound } from "./wrench-CoHNa1B8.mjs";
import "node:async_hooks";
import "node:stream";
import "node:stream/web";
import "util";
import "crypto";
import "async_hooks";
import "stream";
function LoginPage() {
  const navigate = useNavigate();
  const {
    signIn,
    signUp,
    isConfigured
  } = useAuth();
  const [mode, setMode] = reactExports.useState("signin");
  const [email, setEmail] = reactExports.useState("");
  const [password, setPassword] = reactExports.useState("");
  const [fullName, setFullName] = reactExports.useState("");
  const [error, setError] = reactExports.useState(null);
  const [loading, setLoading] = reactExports.useState(false);
  const [signupDone, setSignupDone] = reactExports.useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    if (mode === "signin") {
      const {
        error: err
      } = await signIn(email, password);
      setLoading(false);
      if (err) {
        setError(err);
        return;
      }
      navigate({
        to: "/app"
      });
    } else {
      const {
        error: err
      } = await signUp(email, password, fullName);
      setLoading(false);
      if (err) {
        setError(err);
        return;
      }
      setSignupDone(true);
    }
  };
  if (!isConfigured) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex min-h-screen items-center justify-center bg-background p-4", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { className: "max-w-md w-full", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "font-display text-2xl", children: "Supabase not configured" }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "mt-2 text-sm text-muted-foreground", children: [
        "Copy ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "text-gold", children: ".env.example" }),
        " to ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "text-gold", children: ".env" }),
        " and set",
        " ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "text-gold", children: "VITE_SUPABASE_URL" }),
        " and ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "text-gold", children: "VITE_SUPABASE_ANON_KEY" }),
        ". Then run ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "text-gold", children: "supabase db push" }),
        "."
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(Link, { to: "/", className: "mt-6 inline-block text-sm text-gold hover:underline", children: "← Back home" })
    ] }) });
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex min-h-screen items-center justify-center bg-background p-4", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "w-full max-w-md", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mb-8 flex items-center justify-center gap-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid h-10 w-10 place-items-center rounded-xl bg-gold-gradient text-primary-foreground shadow-glow", children: /* @__PURE__ */ jsxRuntimeExports.jsx(KeyRound, { className: "h-5 w-5" }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-2xl font-semibold", children: [
        "Thumb",
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-gold", children: "It" })
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(Card, { children: signupDone ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-center", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "font-display text-2xl", children: "Check your email" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-2 text-sm text-muted-foreground", children: "Confirm your account, then sign in to continue onboarding." }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { className: "mt-6", onClick: () => {
        setSignupDone(false);
        setMode("signin");
      }, children: "Back to sign in" })
    ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "font-display text-2xl", children: mode === "signin" ? "Sign in" : "Create account" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-1 text-sm text-muted-foreground", children: mode === "signin" ? "Access your estate workspace." : "Join ThumbIt for your community." }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("form", { onSubmit: submit, className: "mt-6 grid gap-4", children: [
        mode === "signup" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { children: "Full name" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(Input, { value: fullName, onChange: (e) => setFullName(e.target.value), required: true })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { children: "Email" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(Input, { type: "email", value: email, onChange: (e) => setEmail(e.target.value), required: true })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { children: "Password" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(Input, { type: "password", value: password, onChange: (e) => setPassword(e.target.value), minLength: 6, required: true })
        ] }),
        error && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-destructive", children: error }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { type: "submit", disabled: loading, className: "w-full", children: loading ? "Please wait…" : mode === "signin" ? "Sign in" : "Sign up" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", className: "mt-4 w-full text-center text-sm text-muted-foreground hover:text-gold", onClick: () => {
        setMode(mode === "signin" ? "signup" : "signin");
        setError(null);
      }, children: mode === "signin" ? "Need an account? Sign up" : "Already have an account? Sign in" })
    ] }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "mt-6 text-center text-xs text-muted-foreground", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Link, { to: "/", className: "hover:text-gold", children: "← Back to home" }),
      " · ",
      /* @__PURE__ */ jsxRuntimeExports.jsx(Link, { to: "/onboarding/estate", className: "hover:text-gold", children: "Set up estate" })
    ] })
  ] }) });
}
export {
  LoginPage as component
};
