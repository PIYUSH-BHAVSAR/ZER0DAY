import { Link } from "react-router-dom";
import { useTranslation } from "../utils/i18n";
import { usePublicChannels } from "../hooks/usePublicData";

function HeroSection() {
  const { t } = useTranslation();
  return (
    <section
      style={{
        background: "#0F172A",
        color: "#F1F5F9",
        padding: "4rem 1.5rem",
        textAlign: "center",
      }}
    >
      <div style={{ maxWidth: "52rem", margin: "0 auto" }}>
        <div
          style={{
            display: "inline-block",
            background: "#FBBF24",
            color: "#78350F",
            padding: "0.25rem 0.75rem",
            borderRadius: "9999px",
            fontSize: "0.75rem",
            fontWeight: 700,
            marginBottom: "1rem",
          }}
        >
          HackFusion 4.0 — Prototype · Synthetic Demonstration Data
        </div>
        <h1
          style={{
            fontSize: "clamp(1.875rem, 5vw, 3rem)",
            fontWeight: 800,
            lineHeight: 1.15,
            marginBottom: "1rem",
          }}
        >
          {t("hero.headline")}
        </h1>
        <p
          style={{
            fontSize: "1.125rem",
            color: "#94A3B8",
            lineHeight: 1.7,
            marginBottom: "2rem",
            maxWidth: "40rem",
            margin: "0 auto 2rem",
          }}
        >
          {t("hero.subheadline")}
        </p>
        <div
          style={{
            display: "flex",
            gap: "0.75rem",
            justifyContent: "center",
            flexWrap: "wrap",
          }}
        >
          <Link
            to="/citizen"
            style={{
              padding: "0.875rem 1.75rem",
              background: "#1D4ED8",
              color: "#fff",
              borderRadius: "0.5rem",
              textDecoration: "none",
              fontWeight: 700,
              fontSize: "1rem",
            }}
          >
            {t("hero.fileBtn")}
          </Link>
          <Link
            to="/citizen"
            style={{
              padding: "0.875rem 1.75rem",
              background: "transparent",
              color: "#F1F5F9",
              border: "1px solid #475569",
              borderRadius: "0.5rem",
              textDecoration: "none",
              fontWeight: 600,
              fontSize: "1rem",
            }}
          >
            {t("hero.trackBtn")}
          </Link>
          <Link
            to="/transparency"
            style={{
              padding: "0.875rem 1.75rem",
              background: "transparent",
              color: "#93C5FD",
              border: "1px solid #1E40AF",
              borderRadius: "0.5rem",
              textDecoration: "none",
              fontWeight: 600,
              fontSize: "1rem",
            }}
          >
            {t("hero.transparencyBtn")}
          </Link>
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  const { t } = useTranslation();
  const steps = [
    {
      n: 1,
      title: "Citizen Reports",
      desc: "Report a civic issue via the web app, phone (IVR) or WhatsApp in English, Hindi or Marathi.",
    },
    {
      n: 2,
      title: "AI Understands",
      desc: "An AI agent extracts the key details, suggests a category and routes it to the responsible department.",
    },
    {
      n: 3,
      title: "Policy Check",
      desc: "Automated policy rules set priority, SLA deadlines and escalation levels. Sensitive cases go to human review.",
    },
    {
      n: 4,
      title: "Department Works",
      desc: "An officer resolves the issue on the ground and submits photo evidence. Missed deadlines trigger escalation.",
    },
    {
      n: 5,
      title: "Citizen Confirms",
      desc: "You confirm resolution — or reopen the same grievance if the issue is not resolved. No complaint closes silently.",
    },
  ];
  return (
    <section
      style={{ padding: "3rem 1.5rem", background: "var(--color-page-bg)" }}
    >
      <div style={{ maxWidth: "72rem", margin: "0 auto" }}>
        <h2
          style={{
            fontSize: "1.5rem",
            fontWeight: 700,
            color: "var(--color-text-primary)",
            marginBottom: "0.5rem",
          }}
        >
          {t("howItWorks.title")}
        </h2>
        <p
          style={{ color: "var(--color-text-secondary)", marginBottom: "2rem" }}
        >
          Sensitive or uncertain decisions require human review. Missed
          deadlines trigger automatic escalation. Every complaint resolves
          through citizen confirmation — not just departmental action.
        </p>
        <ol
          style={{
            listStyle: "none",
            margin: 0,
            padding: 0,
            display: "flex",
            flexWrap: "wrap",
            gap: "1rem",
          }}
        >
          {steps.map(({ n, title, desc }) => (
            <li
              key={n}
              style={{
                flex: "1 1 14rem",
                background: "var(--color-surface)",
                border: "1px solid var(--color-border)",
                borderRadius: "0.5rem",
                padding: "1.25rem",
              }}
            >
              <div
                style={{
                  width: "2rem",
                  height: "2rem",
                  borderRadius: "50%",
                  background: "#1D4ED8",
                  color: "#fff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: 700,
                  fontSize: "0.875rem",
                  marginBottom: "0.75rem",
                }}
              >
                {n}
              </div>
              <h3
                style={{
                  fontWeight: 700,
                  fontSize: "1rem",
                  marginBottom: "0.375rem",
                }}
              >
                {title}
              </h3>
              <p
                style={{
                  fontSize: "0.875rem",
                  color: "var(--color-text-secondary)",
                  lineHeight: 1.6,
                }}
              >
                {desc}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function PlatformFeatures() {
  const { t } = useTranslation();
  const features = [
    "Report in Marathi, Hindi or English — text or voice.",
    "AI classifies your complaint and routes it to the right department.",
    "Multiple citizens reporting the same issue are grouped — no duplicate work.",
    "Missed SLA deadlines automatically escalate to supervisors.",
    "Officers submit geotagged photo evidence to confirm repairs.",
    "Sensitive complaints receive restricted human review before disclosure.",
    "Track your complaint's progress through citizen-safe status updates.",
    "Public transparency data shows aggregate performance without private details.",
  ];
  return (
    <section
      style={{ padding: "3rem 1.5rem", background: "var(--color-surface)" }}
    >
      <div style={{ maxWidth: "72rem", margin: "0 auto" }}>
        <h2
          style={{
            fontSize: "1.5rem",
            fontWeight: 700,
            color: "var(--color-text-primary)",
            marginBottom: "1.5rem",
          }}
        >
          {t("features.title")}
        </h2>
        <ul
          style={{
            margin: 0,
            padding: 0,
            listStyle: "none",
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(16rem, 1fr))",
            gap: "1rem",
          }}
        >
          {features.map((feature) => (
            <li
              key={feature}
              style={{
                background: "var(--color-page-bg)",
                border: "1px solid var(--color-border)",
                borderRadius: "0.5rem",
                padding: "1rem",
                fontSize: "0.9375rem",
                lineHeight: 1.6,
              }}
            >
              {feature}
            </li>
          ))}
        </ul>
        <p
          style={{
            marginTop: "1rem",
            fontSize: "0.75rem",
            color: "var(--color-text-secondary)",
          }}
        >
          Features describe the prototype design intent. Some capabilities are
          simulated in this demonstration.
        </p>
      </div>
    </section>
  );
}

function CommunicationChannels() {
  const { t } = useTranslation();
  const { data: channels } = usePublicChannels();
  const displayChannels = channels ?? [
    {
      channel: "WEB" as const,
      availability: "AVAILABLE" as const,
      note: "File and track complaints online.",
      routePath: "/citizen",
    },
    {
      channel: "VOICE" as const,
      availability: "DEMONSTRATION_ONLY" as const,
      note: "Voice-enabled reporting via the web app (Sarvam AI mock).",
    },
    {
      channel: "WHATSAPP" as const,
      availability: "DEMONSTRATION_ONLY" as const,
      note: "WhatsApp integration is simulated. No real messages are sent.",
    },
    {
      channel: "IVR" as const,
      availability: "NOT_CONFIGURED" as const,
      note: "IVR telephony is not configured for this demonstration.",
    },
  ];
  const AVAILABILITY_LABELS: Record<string, string> = {
    AVAILABLE: "Available",
    DEMONSTRATION_ONLY: "Demonstration only",
    NOT_CONFIGURED: "Not configured",
    COMING_SOON: "Coming soon",
  };
  const CHANNEL_LABELS: Record<string, string> = {
    WEB: "Web App",
    VOICE: "Voice (Sarvam AI)",
    WHATSAPP: "WhatsApp",
    IVR: "Phone (IVR)",
  };
  return (
    <section
      style={{ padding: "3rem 1.5rem", background: "var(--color-page-bg)" }}
    >
      <div style={{ maxWidth: "72rem", margin: "0 auto" }}>
        <h2
          style={{
            fontSize: "1.5rem",
            fontWeight: 700,
            color: "var(--color-text-primary)",
            marginBottom: "0.5rem",
          }}
        >
          {t("channels.title")}
        </h2>
        <p
          style={{ color: "var(--color-text-secondary)", marginBottom: "2rem" }}
        >
          No real phone numbers or WhatsApp links are provided for channels that
          are not operational.
        </p>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(14rem, 1fr))",
            gap: "1rem",
          }}
        >
          {displayChannels.map((ch) => (
            <div
              key={ch.channel}
              style={{
                background: "var(--color-surface)",
                border: "1px solid var(--color-border)",
                borderRadius: "0.5rem",
                padding: "1.25rem",
              }}
            >
              <h3 style={{ fontWeight: 700, marginBottom: "0.5rem" }}>
                {CHANNEL_LABELS[ch.channel] ?? ch.channel}
              </h3>
              <p
                style={{
                  fontSize: "0.875rem",
                  fontWeight: 600,
                  color:
                    ch.availability === "AVAILABLE"
                      ? "var(--color-success)"
                      : "var(--color-text-secondary)",
                  marginBottom: "0.5rem",
                }}
              >
                {AVAILABILITY_LABELS[ch.availability] ?? ch.availability}
              </p>
              {ch.note && (
                <p
                  style={{
                    fontSize: "0.875rem",
                    color: "var(--color-text-secondary)",
                  }}
                >
                  {ch.note}
                </p>
              )}
              {ch.routePath && ch.availability === "AVAILABLE" && (
                <Link
                  to={ch.routePath}
                  style={{
                    display: "inline-block",
                    marginTop: "0.75rem",
                    fontSize: "0.875rem",
                    color: "var(--color-primary)",
                    fontWeight: 600,
                    textDecoration: "none",
                  }}
                >
                  Open →
                </Link>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function AIAndOversight() {
  return (
    <section
      style={{ padding: "3rem 1.5rem", background: "var(--color-surface)" }}
    >
      <div style={{ maxWidth: "52rem", margin: "0 auto" }}>
        <h2
          style={{
            fontSize: "1.5rem",
            fontWeight: 700,
            color: "var(--color-text-primary)",
            marginBottom: "0.75rem",
          }}
        >
          AI and human oversight
        </h2>
        <p style={{ color: "var(--color-text-secondary)", lineHeight: 1.7 }}>
          AI agents in this system make recommendations — they classify
          complaints, suggest priorities and propose resolution plans. Human
          officers review and authorize all decisions for sensitive cases. No
          complaint closes without either citizen confirmation or an authorized
          human reviewer override. The system assists government staff; it does
          not replace their judgment. Not every complaint can be resolved
          autonomously — physical issues require real on-the-ground work.
        </p>
      </div>
    </section>
  );
}

function FAQSection() {
  const { t } = useTranslation();
  const faqs = [
    {
      q: "How do I report a grievance?",
      a: 'Click "File a Grievance" and use the web chatbot. Report in English, Hindi or Marathi via text or voice. IVR and WhatsApp are available as demonstrations in this prototype.',
    },
    {
      q: "How can I track my complaint?",
      a: 'Click "Track Your Grievance" and enter your complaint reference. Your reference is provided at the time of submission.',
    },
    {
      q: "Can I report an issue using voice?",
      a: "Yes, through the web app. IVR phone reporting is included as a simulation in this prototype; a real telephony provider is not yet configured.",
    },
    {
      q: "What happens after submitting a complaint?",
      a: "An AI agent classifies your complaint, the system assigns it to a department and an officer is notified. You can track progress and will be contacted when resolution is reported.",
    },
    {
      q: "How are duplicate complaints handled?",
      a: "Multiple citizens reporting the same issue are grouped into a shared incident. Each citizen retains their own independent grievance reference and feedback lifecycle.",
    },
    {
      q: "What happens if the department misses its deadline?",
      a: "The system automatically escalates the case to a supervisor, then to a senior officer. A senior-level breach triggers mandatory human intervention.",
    },
    {
      q: "Can I dispute a reported resolution?",
      a: "Yes. When resolution is reported you will be asked to confirm or dispute. Disputing reopens the original grievance and triggers escalation.",
    },
    {
      q: "Is my personal information publicly visible?",
      a: "No. The public transparency pages show only anonymous aggregate statistics and broad-area issue summaries. No names, contact details, locations or photographs are ever made public.",
    },
    {
      q: "Which reporting channels are currently available?",
      a: "The web app is fully available. Voice reporting through the web app is simulated using a mock Sarvam AI adapter. WhatsApp and IVR phone channels are included as demonstrations but do not send or receive real messages in this prototype.",
    },
  ];
  return (
    <section
      style={{ padding: "3rem 1.5rem", background: "var(--color-page-bg)" }}
    >
      <div style={{ maxWidth: "52rem", margin: "0 auto" }}>
        <h2
          style={{
            fontSize: "1.5rem",
            fontWeight: 700,
            color: "var(--color-text-primary)",
            marginBottom: "1.5rem",
          }}
        >
          {t("faq.title")}
        </h2>
        <dl style={{ margin: 0 }}>
          {faqs.map(({ q, a }) => (
            <div
              key={q}
              style={{
                borderBottom: "1px solid var(--color-border)",
                paddingBottom: "1rem",
                marginBottom: "1rem",
              }}
            >
              <dt
                style={{
                  fontWeight: 700,
                  fontSize: "0.9375rem",
                  marginBottom: "0.375rem",
                }}
              >
                {q}
              </dt>
              <dd
                style={{
                  margin: 0,
                  fontSize: "0.875rem",
                  color: "var(--color-text-secondary)",
                  lineHeight: 1.7,
                }}
              >
                {a}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

export function LandingPage() {
  return (
    <>
      <HeroSection />
      <HowItWorks />
      <PlatformFeatures />
      <CommunicationChannels />
      <AIAndOversight />
      <FAQSection />
    </>
  );
}
