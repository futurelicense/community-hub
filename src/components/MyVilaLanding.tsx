import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from "react";
import { Link } from "@tanstack/react-router";
import { Menu, X } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { SeoJsonLd } from "@/components/SeoJsonLd";
import {
  CONTACT_EMAIL,
  LANDING_FAQ,
  faqPageJsonLd,
  organizationJsonLd,
  softwareApplicationJsonLd,
  webSiteJsonLd,
} from "@/lib/seo";
import heroImage from "@/assets/landing/hero.webp";
import residentImage from "@/assets/landing/resident.webp";
import estateImage from "@/assets/landing/estate-os.webp";
import kuraImage from "@/assets/landing/kura.webp";
import styles from "./MyVilaLanding.module.css";

const PRODUCTS = [
  {
    id: "resident",
    title: "MyVila Resident App",
    summary: "Everyday living, simplified for residents.",
    description: "Digital visitor passes, payments, maintenance requests and community notices.",
    image: residentImage,
    imageAlt: "MyVila resident app showing visitor, payment, maintenance and community tools",
    destination: "/login",
    action: "Open resident app",
  },
  {
    id: "estate",
    title: "Vila Estate OS",
    summary: "Run your estate with operations, finance and security in one place.",
    description: "Manage residents, collections, security, governance and estate operations.",
    image: estateImage,
    imageAlt: "Vila Estate OS operations dashboard on a laptop",
    destination: "/onboarding/estate",
    action: "Set up your estate",
  },
  {
    id: "kura",
    title: "Kura Engine",
    summary: "Discover, list and manage property opportunities.",
    description:
      "Discover properties, connect with real estate professionals and manage property inventory.",
    image: kuraImage,
    imageAlt: "Kura property discovery preview with modern residential homes",
    destination: null,
    action: null,
  },
] as const;

const FEATURES = [
  ["Access & Security", "Visitor management, entry control and real-time logs."],
  ["Estate Operations", "Residents, payments, maintenance and reporting."],
  ["Community Living", "Stay informed, access services and engage with your community."],
] as const;

type Modal = "demo" | (typeof PRODUCTS)[number]["id"] | null;

function Brand() {
  return (
    <>
      <svg viewBox="0 0 48 52" fill="none" stroke="#f0c65c" strokeWidth="2.5" aria-hidden="true">
        <path d="M24 3 44 13v18L24 49 4 31V13Z" />
        <path d="m12 25 12-12 12 12M16 22v13h6v-9h5v9h5V22" />
      </svg>
      <span>MyVila</span>
    </>
  );
}

export default function MyVilaLanding() {
  const opener = useRef<HTMLButtonElement | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [demoFields, setDemoFields] = useState({
    name: "",
    email: "",
    company: "",
    units: "Under 50",
  });
  const [modal, setModal] = useState<Modal>(null);
  const [emailDraft, setEmailDraft] = useState<string | null>(null);
  const [formError, setFormError] = useState("");
  const selectedProduct = PRODUCTS.find((product) => product.id === modal);

  useEffect(() => {
    if (!menuOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [menuOpen]);

  const openDemo = (event?: MouseEvent<HTMLButtonElement>) => {
    if (modal === null && event) opener.current = event.currentTarget;
    setDemoFields({ name: "", email: "", company: "", units: "Under 50" });
    setMenuOpen(false);
    setEmailDraft(null);
    setFormError("");
    setModal("demo");
  };

  const prepareDemoRequest = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name") ?? "").trim();
    const email = String(data.get("email") ?? "").trim();
    const company = String(data.get("company") ?? "").trim();
    if (!name || !email || !company) {
      setFormError("Please enter your name, email, and estate or company.");
      return;
    }
    const body = `Hello MyVila,\n\nI'd like to book a demo.\n\nName: ${name}\nWork email: ${email}\nEstate or company: ${company}\nResidential units: ${data.get("units")}\n\nPlease contact me to arrange a walkthrough.`;
    setDemoFields({ name, email, company, units: String(data.get("units")) });
    setEmailDraft(
      `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`MyVila demo request — ${company}`)}&body=${encodeURIComponent(body)}`,
    );
    setFormError("");
  };

  return (
    <div className={`myvila-landing ${styles.page}`} id="home">
      <SeoJsonLd data={organizationJsonLd()} />
      <SeoJsonLd data={webSiteJsonLd()} />
      <SeoJsonLd data={softwareApplicationJsonLd()} />
      <SeoJsonLd data={faqPageJsonLd()} />
      <a className={`${styles.button} ${styles.skip}`} href="#landing-main">
        Skip to content
      </a>
      <header className={styles.header}>
        <nav className={`${styles.wrap} ${styles.nav}`} aria-label="Main navigation">
          <a className={styles.brand} href="#home" aria-label="MyVila home">
            <Brand />
          </a>
          <div
            className={`${styles.links} ${menuOpen ? styles.linksOpen : ""}`}
            id="landing-navigation"
          >
            {[
              ["Home", "#home"],
              ["Platform", "#platform"],
              ["Solutions", "#why"],
              ["FAQs", "#faq"],
            ].map(([label, href]) => (
              <a key={href} href={href} onClick={() => setMenuOpen(false)}>
                {label}
              </a>
            ))}
            <Link to="/login" onClick={() => setMenuOpen(false)}>
              Sign in
            </Link>
          </div>
          <button type="button" className={styles.button} onClick={openDemo}>
            Book a Demo <span aria-hidden="true">→</span>
          </button>
          <button
            type="button"
            className={styles.menu}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-controls="landing-navigation"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </nav>
      </header>
      <main id="landing-main">
        <section className={styles.hero} aria-labelledby="landing-title">
          <img
            className={styles.heroImage}
            src={heroImage}
            alt="Modern gated residential estate with a MyVila entrance, concept illustration"
            fetchPriority="high"
          />
          <div className={`${styles.wrap} ${styles.heroContent}`}>
            <div className={styles.eyebrow}>Residential operating system</div>
            <h1 className={styles.title} id="landing-title">
              Better living.
              <br />
              <span>Smarter estates.</span>
            </h1>
            <p className={styles.lead}>
              A unified platform for secure access, estate operations, community engagement, and
              property management.
            </p>
            <div className={styles.actions}>
              <button type="button" className={styles.button} onClick={openDemo}>
                Book a Demo <span aria-hidden="true">→</span>
              </button>
              <a className={`${styles.button} ${styles.outline}`} href="#platform">
                Explore Platform
              </a>
            </div>
            <div className={styles.benefits}>
              <span>
                <b aria-hidden="true">◇</b>Secure
                <br />
                communities
              </span>
              <span>
                <b aria-hidden="true">▱</b>Efficient
                <br />
                operations
              </span>
              <span>
                <b aria-hidden="true">◎</b>Connected
                <br />
                residents
              </span>
            </div>
          </div>
        </section>
        <section className={styles.platform} id="platform" aria-labelledby="platform-title">
          <div className={styles.wrap}>
            <div className={styles.eyebrow}>The MyVila platform</div>
            <h2 className={styles.heading} id="platform-title">
              A complete ecosystem for modern residential living.
            </h2>
            <p>
              Three integrated solutions for residents, estate managers and real estate
              professionals.
            </p>
            <div className={styles.grid}>
              {PRODUCTS.map((product) => (
                <button
                  key={product.id}
                  type="button"
                  className={styles.product}
                  onClick={(event) => {
                    opener.current = event.currentTarget;
                    setModal(product.id);
                  }}
                  aria-label={`Explore ${product.title}`}
                  aria-haspopup="dialog"
                >
                  <img src={product.image} alt={product.imageAlt} loading="lazy" decoding="async" />
                  <div className={styles.productContent}>
                    <h3>{product.title}</h3>
                    <p>{product.summary}</p>
                    <span className={styles.arrow} aria-hidden="true">
                      →
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>
        <section className={styles.why} id="why" aria-labelledby="why-title">
          <div className={`${styles.wrap} ${styles.split}`}>
            <div>
              <div className={styles.eyebrow}>Why MyVila</div>
              <h2 className={styles.heading} id="why-title">
                More than management.
                <br />A connected community.
              </h2>
              <p>
                From secure access and payments to maintenance and local services, bring your estate
                together in one intelligent platform.
              </p>
            </div>
            <div>
              {FEATURES.map(([title, description]) => (
                <div className={styles.feature} key={title}>
                  <b>{title}</b>
                  <p>{description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
        <section className={styles.faq} id="faq" aria-labelledby="faq-title">
          <div className={styles.wrap}>
            <h2 className={styles.heading} id="faq-title">
              Good to know.
            </h2>
            {LANDING_FAQ.map((faq) => (
              <details key={faq.question}>
                <summary>{faq.question}</summary>
                <p>{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>
        <section className={styles.end} aria-labelledby="cta-title">
          <h2 className={styles.heading} id="cta-title">
            Bring your community together.
          </h2>
          <p>Discover what MyVila can do for your estate.</p>
          <button type="button" className={styles.button} onClick={openDemo}>
            Book a Demo <span aria-hidden="true">→</span>
          </button>
        </section>
      </main>
      <footer className={styles.footer}>
        <b>MyVila</b>
        <div className={styles.footerLinks}>
          <Link to="/login">Sign in</Link>
          <span>Better living. Smarter estates.</span>
        </div>
      </footer>
      <Dialog
        open={modal !== null}
        onOpenChange={(open) => {
          if (!open) setModal(null);
        }}
      >
        <DialogContent
          className={styles.dialog}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            if (opener.current?.isConnected) opener.current.focus();
          }}
        >
          <DialogTitle>{modal === "demo" ? "Book a demo" : selectedProduct?.title}</DialogTitle>
          <DialogDescription className={styles.description}>
            {modal === "demo"
              ? "Tell us about your community and prepare a request for our team."
              : selectedProduct?.description}
          </DialogDescription>
          {modal === "demo" ? (
            emailDraft ? (
              <div aria-live="polite">
                <p>
                  Your request is ready. Open your email app and send it to our team to arrange your
                  demo.
                </p>
                <div className={styles.dialogActions}>
                  <a className={styles.button} href={emailDraft}>
                    Send request by email <span aria-hidden="true">→</span>
                  </a>
                  <button
                    type="button"
                    className={styles.textLink}
                    onClick={() => setEmailDraft(null)}
                  >
                    Edit details
                  </button>
                </div>
              </div>
            ) : (
              <form className={styles.form} onSubmit={prepareDemoRequest}>
                <label htmlFor="demo-name">
                  Name
                  <input
                    id="demo-name"
                    name="name"
                    defaultValue={demoFields.name}
                    required
                    autoComplete="name"
                    maxLength={120}
                  />
                </label>
                <label htmlFor="demo-email">
                  Work email
                  <input
                    id="demo-email"
                    name="email"
                    defaultValue={demoFields.email}
                    required
                    type="email"
                    autoComplete="email"
                    maxLength={254}
                  />
                </label>
                <label htmlFor="demo-company">
                  Estate or company
                  <input
                    id="demo-company"
                    name="company"
                    defaultValue={demoFields.company}
                    required
                    autoComplete="organization"
                    maxLength={160}
                  />
                </label>
                <label htmlFor="demo-units">
                  Residential units
                  <select id="demo-units" name="units" defaultValue={demoFields.units}>
                    <option>Under 50</option>
                    <option>50–200</option>
                    <option>201–500</option>
                    <option>500+</option>
                  </select>
                </label>
                {formError && <p role="alert">{formError}</p>}
                <button type="submit" className={styles.button}>
                  Prepare demo request <span aria-hidden="true">→</span>
                </button>
                <p className={styles.formNote}>You’ll send your request through your email app.</p>
              </form>
            )
          ) : (
            <div className={styles.dialogActions}>
              <button type="button" className={styles.button} onClick={openDemo}>
                Book a Demo <span aria-hidden="true">→</span>
              </button>
              {selectedProduct?.destination && (
                <Link className={styles.textLink} to={selectedProduct.destination}>
                  {selectedProduct.action}
                </Link>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
