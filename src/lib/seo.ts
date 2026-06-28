/** Site-wide SEO configuration. Set VITE_SITE_URL in production (e.g. https://myvila.app). */
export const SITE_NAME = "MyVila App";
export const SITE_TAGLINE = "VilaNow Intelligence";
export const SITE_DESCRIPTION =
  "MyVila is the intelligent operating system for residential estates — gate security, digital levies, resident app, governance, and live operations for GRCs and estate managers in Nigeria.";
export const SITE_LOCALE = "en_NG";
export const TWITTER_HANDLE = "@MyVilaApp";
export const CONTACT_EMAIL = "hello@myvila.app";

export function getSiteUrl(): string {
  const raw = import.meta.env.VITE_SITE_URL as string | undefined;
  const base = (raw?.trim() || "https://myvila.app").replace(/\/+$/, "");
  return base;
}

export function absoluteUrl(path = "/"): string {
  const p = path.startsWith("/") ? path : `/${path}`;
  return `${getSiteUrl()}${p === "/" ? "" : p}`;
}

export function isPrivateRoute(pathname: string): boolean {
  return (
    pathname.startsWith("/app") ||
    pathname.startsWith("/onboarding") ||
    pathname === "/login"
  );
}

export type PageSeoInput = {
  title: string;
  description: string;
  path?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  noindex?: boolean;
  keywords?: string[];
};

export function buildPageHead(input: PageSeoInput) {
  const path = input.path ?? "/";
  const url = absoluteUrl(path);
  const ogImage = input.ogImage ?? absoluteUrl("/og-image.png");
  const title = input.title;
  const description = input.description;
  const ogTitle = input.ogTitle ?? title;
  const ogDescription = input.ogDescription ?? description;
  const noindex = input.noindex ?? isPrivateRoute(path);

  return {
    meta: [
      { title },
      { name: "description", content: description },
      ...(input.keywords?.length
        ? [{ name: "keywords", content: input.keywords.join(", ") }]
        : []),
      { name: "robots", content: noindex ? "noindex, nofollow" : "index, follow" },
      { name: "author", content: "MyVila" },
      { name: "application-name", content: SITE_NAME },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: SITE_NAME },
      { property: "og:title", content: ogTitle },
      { property: "og:description", content: ogDescription },
      { property: "og:url", content: url },
      { property: "og:locale", content: SITE_LOCALE },
      { property: "og:image", content: ogImage },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: `${SITE_NAME} — estate operating system` },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:site", content: TWITTER_HANDLE },
      { name: "twitter:title", content: ogTitle },
      { name: "twitter:description", content: ogDescription },
      { name: "twitter:image", content: ogImage },
      { name: "twitter:image:alt", content: `${SITE_NAME} — estate operating system` },
    ],
    links: [{ rel: "canonical", href: url }],
  };
}

export function homePageHead() {
  return buildPageHead({
    title: "MyVila App — Intelligent Operating System for Residential Estates",
    description:
      "Unify gate security, digital levies, resident life, estate governance, and operations in one whitelabel platform. Built for GRCs, facility managers, and gated communities in Nigeria.",
    path: "/",
    ogTitle: "MyVila App — VilaNow Intelligence for Estates",
    ogDescription:
      "QR visitor access, digital levies, Paystack wallet, governance meetings, and live gate intelligence — one platform for your entire estate.",
    keywords: [
      "estate management software Nigeria",
      "gated community app",
      "GRC software",
      "residential estate operations",
      "visitor QR gate access",
      "digital estate levies",
      "Paystack estate payments",
      "estate security app",
      "facility management Nigeria",
      "estate governance platform",
      "MyVila",
      "VilaNow",
    ],
  });
}

export function loginPageHead() {
  return buildPageHead({
    title: "Sign in — MyVila App",
    description: "Sign in to your MyVila estate workspace — residents, managers, guards, and platform admins.",
    path: "/login",
    noindex: true,
  });
}

export const LANDING_FAQ = [
  {
    question: "What is MyVila App?",
    answer:
      "MyVila is an intelligent operating system for residential estates. It combines gate security, visitor QR access, digital levies, resident mobile app, optional marketplace, estate governance, and manager dashboards in one whitelabel platform.",
  },
  {
    question: "Who is MyVila built for?",
    answer:
      "MyVila is built for GRCs, estate managers, facility teams, security guards, and residents in gated communities and residential developments across Nigeria.",
  },
  {
    question: "How does visitor access work?",
    answer:
      "Residents generate time-bound visitor codes or QR passes from the MyVila app. Guards verify entries at the gate with the security scanner. Every entry and exit is logged with a full audit trail.",
  },
  {
    question: "Can we collect estate levies digitally?",
    answer:
      "Yes. MyVila includes estate wallets, levy configuration, Paystack top-ups, payment tracking, and finance visibility for managers and treasurers.",
  },
  {
    question: "Does MyVila support estate governance and meetings?",
    answer:
      "Yes. Assign leadership roles (Chairman, Secretary, Treasurer, Block Head), schedule weekly or monthly meetings, publish minutes, route complaints to portfolio heads, and run committee chat channels.",
  },
  {
    question: "Can our estate use our own branding?",
    answer:
      "Yes. MyVila supports whitelabel branding — your estate logo, colours, display name, and optional custom domain in the resident app.",
  },
  {
    question: "How long does a pilot rollout take?",
    answer:
      "Most estates go live within a week: discovery call, estate setup, resident invites, guard training, and QR visitor flow on day one.",
  },
] as const;

export function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE_NAME,
    alternateName: SITE_TAGLINE,
    url: getSiteUrl(),
    logo: absoluteUrl("/og-image.png"),
    email: CONTACT_EMAIL,
    description: SITE_DESCRIPTION,
    areaServed: { "@type": "Country", name: "Nigeria" },
    knowsAbout: [
      "Estate management",
      "Gated community security",
      "Digital levy collection",
      "Residential facility operations",
    ],
  };
}

export function softwareApplicationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: SITE_NAME,
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web, iOS, Android",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "NGN",
      description: "Contact for estate pilot pricing",
    },
    description: SITE_DESCRIPTION,
    url: getSiteUrl(),
    featureList: [
      "QR visitor access and gate scanner",
      "Digital levies and Paystack wallet",
      "Resident mobile app",
      "Estate governance and meetings",
      "Complaint routing to portfolio heads",
      "Panic alerts and security incidents",
      "Whitelabel estate branding",
    ],
  };
}

export function faqPageJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: LANDING_FAQ.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}

export function webSiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: getSiteUrl(),
    description: SITE_DESCRIPTION,
    publisher: { "@type": "Organization", name: SITE_NAME },
  };
}

export function defaultRootLinks() {
  return [
    { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
    { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
    { rel: "manifest", href: "/site.webmanifest" },
  ];
}

export function defaultRootMeta() {
  return [
    { charSet: "utf-8" },
    {
      name: "viewport",
      content: "width=device-width, initial-scale=1, viewport-fit=cover",
    },
    { name: "theme-color", content: "#050505" },
    { name: "color-scheme", content: "dark" },
    { name: "apple-mobile-web-app-capable", content: "yes" },
    { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
    { name: "apple-mobile-web-app-title", content: SITE_NAME },
    { name: "format-detection", content: "telephone=no" },
  ];
}
