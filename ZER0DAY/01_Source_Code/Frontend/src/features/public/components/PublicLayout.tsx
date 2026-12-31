import { ConnectBrand } from "../../../shared/ConnectBrand";
import React from "react";
import { Link, NavLink } from "react-router-dom";
import { PublicI18nProvider, useTranslation } from "../utils/i18n";
import type { Lang } from "../utils/translations";

function Header() {
  const { t, lang, setLang } = useTranslation();
  const [menuOpen, setMenuOpen] = React.useState(false);

  const navItems: Array<{ label: string; to: string }> = [
    { label: t("nav.home"), to: "/" },
    { label: t("nav.transparency"), to: "/transparency" },
    { label: t("nav.issues"), to: "/public/issues" },
  ];

  return (
    <header
      style={{ background: "#0F172A", borderBottom: "1px solid #1E293B" }}
    >
      <div
        style={{
          maxWidth: "72rem",
          margin: "0 auto",
          padding: "0 1.5rem",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          height: "3.5rem",
          gap: "1rem",
        }}
      >
        <Link
          to="/"
          style={{
            fontWeight: 800,
            fontSize: "1.0625rem",
            color: "#FFFFFF",
            textDecoration: "none",
            whiteSpace: "nowrap",
          }}
        >
          <ConnectBrand />
        </Link>

        {/* Desktop nav */}
        <nav
          aria-label="Public navigation"
          style={{ display: "flex", gap: "1.5rem", alignItems: "center" }}
        >
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              style={({ isActive }) => ({
                fontSize: "0.9375rem",
                color: isActive ? "#FFFFFF" : "#94A3B8",
                textDecoration: "none",
                fontWeight: isActive ? 600 : 400,
              })}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
          {/* Language selector */}
          <label
            htmlFor="lang-select"
            style={{
              position: "absolute",
              width: 1,
              height: 1,
              overflow: "hidden",
              clip: "rect(0,0,0,0)",
            }}
          >
            Select language
          </label>
          <select
            id="lang-select"
            value={lang}
            onChange={(e) => setLang(e.target.value as Lang)}
            style={{
              background: "#1E293B",
              color: "#F1F5F9",
              border: "1px solid #334155",
              borderRadius: "0.375rem",
              padding: "0.25rem 0.5rem",
              fontSize: "0.8125rem",
              cursor: "pointer",
            }}
            aria-label="Select language"
          >
            <option value="en">EN</option>
            <option value="hi">हि</option>
            <option value="mr">म</option>
          </select>

          <Link
            to="/citizen"
            style={{
              padding: "0.5rem 1rem",
              background: "#1D4ED8",
              color: "#fff",
              borderRadius: "0.375rem",
              textDecoration: "none",
              fontSize: "0.875rem",
              fontWeight: 600,
              whiteSpace: "nowrap",
            }}
          >
            {t("nav.fileComplaint")}
          </Link>

          {/* Mobile hamburger */}
          <button
            type="button"
            aria-label={
              menuOpen ? "Close navigation menu" : "Open navigation menu"
            }
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((o) => !o)}
            style={{
              background: "transparent",
              border: "none",
              color: "#F1F5F9",
              cursor: "pointer",
              fontSize: "1.25rem",
              lineHeight: 1,
              padding: "0.25rem",
            }}
          >
            {menuOpen ? "✕" : "☰"}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {menuOpen && (
        <div
          role="dialog"
          aria-label="Mobile navigation"
          style={{
            background: "#1E293B",
            padding: "1rem 1.5rem",
            borderTop: "1px solid #334155",
          }}
        >
          <ul
            style={{
              listStyle: "none",
              margin: 0,
              padding: 0,
              display: "flex",
              flexDirection: "column",
              gap: "0.75rem",
            }}
          >
            {navItems.map((item) => (
              <li key={item.to}>
                <Link
                  to={item.to}
                  onClick={() => setMenuOpen(false)}
                  style={{
                    color: "#F1F5F9",
                    textDecoration: "none",
                    fontSize: "1rem",
                  }}
                >
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <Link
                to="/citizen"
                onClick={() => setMenuOpen(false)}
                style={{
                  color: "#93C5FD",
                  textDecoration: "none",
                  fontWeight: 600,
                }}
              >
                {t("nav.fileComplaint")}
              </Link>
            </li>
            <li>
              <Link
                to="/citizen"
                onClick={() => setMenuOpen(false)}
                style={{ color: "#93C5FD", textDecoration: "none" }}
              >
                {t("nav.trackComplaint")}
              </Link>
            </li>
          </ul>
        </div>
      )}
    </header>
  );
}

function Footer() {
  const { t } = useTranslation();
  return (
    <footer
      style={{
        background: "#0F172A",
        borderTop: "1px solid #1E293B",
        padding: "2rem 1.5rem",
        color: "#94A3B8",
        fontSize: "0.8125rem",
      }}
    >
      <div style={{ maxWidth: "72rem", margin: "0 auto" }}>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "2rem",
            marginBottom: "1.5rem",
          }}
        >
          <div>
            <p
              style={{
                fontWeight: 700,
                color: "#F1F5F9",
                marginBottom: "0.5rem",
              }}
            >
              CivicResolve AI
            </p>
            <p style={{ lineHeight: 1.6 }}>
              HackFusion 4.0 — hackathon prototype only.
              <br />
              Not an official government service.
            </p>
          </div>
          <div>
            <p
              style={{
                fontWeight: 600,
                color: "#F1F5F9",
                marginBottom: "0.5rem",
              }}
            >
              Quick links
            </p>
            <ul
              style={{
                listStyle: "none",
                margin: 0,
                padding: 0,
                display: "flex",
                flexDirection: "column",
                gap: "0.375rem",
              }}
            >
              {[
                { label: "Home", to: "/" },
                { label: "Transparency", to: "/transparency" },
                { label: "Public Issues", to: "/public/issues" },
                { label: "File Grievance", to: "/citizen" },
                { label: "Track Grievance", to: "/citizen" },
              ].map((link) => (
                <li key={`${link.label}-${link.to}`}>
                  <Link
                    to={link.to}
                    style={{ color: "#93C5FD", textDecoration: "none" }}
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p
              style={{
                fontWeight: 600,
                color: "#F1F5F9",
                marginBottom: "0.5rem",
              }}
            >
              Privacy
            </p>
            <p style={{ lineHeight: 1.6, maxWidth: "24rem" }}>
              Public transparency records exclude all private citizen
              information — no names, contact details, exact locations or
              private photographs are displayed. Sensitive grievances are
              excluded from public data entirely.
            </p>
          </div>
          <div>
            <p
              style={{
                fontWeight: 600,
                color: "#F1F5F9",
                marginBottom: "0.5rem",
              }}
            >
              Accessibility
            </p>
            <p style={{ lineHeight: 1.6 }}>
              Keyboard-navigable, screen-reader friendly. Multilingual: English,
              हिन्दी, मराठी.
            </p>
          </div>
        </div>
        <p style={{ borderTop: "1px solid #1E293B", paddingTop: "1rem" }}>
          {t("footer.disclaimer")}
        </p>
      </div>
    </footer>
  );
}

interface PublicLayoutProps {
  children: React.ReactNode;
}

export function PublicLayout({ children }: PublicLayoutProps) {
  return (
    <PublicI18nProvider>
      <div
        className="nc nc-public"
        style={{
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          background: "var(--color-page-bg)",
        }}
      >
        <Header />
        <main style={{ flex: 1 }}>{children}</main>
        <Footer />
      </div>
    </PublicI18nProvider>
  );
}
