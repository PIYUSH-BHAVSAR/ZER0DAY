import { Link } from "react-router-dom";

export function LandingPage() {
  return (
    <div
      style={{ maxWidth: "72rem", margin: "0 auto", padding: "2rem 1.5rem" }}
    >
      {/* Hero */}
      <section
        style={{
          textAlign: "center",
          padding: "3rem 1rem",
          marginBottom: "3rem",
        }}
      >
        <h1
          style={{
            fontSize: "clamp(1.75rem, 5vw, 2.5rem)",
            fontWeight: 800,
            color: "var(--color-text-primary)",
            marginBottom: "0.75rem",
          }}
        >
          HackFusion Grievance Redressal System
        </h1>
        <p
          style={{
            fontSize: "1.125rem",
            color: "var(--color-text-secondary)",
            marginBottom: "1rem",
          }}
        >
          AI-Assisted Civic Complaint Management — Prototype
        </p>
        <div
          style={{
            display: "inline-block",
            background: "#FEF3C7",
            border: "1px solid #FDE68A",
            borderRadius: "0.5rem",
            padding: "0.5rem 1rem",
            fontSize: "0.875rem",
            color: "#92400E",
            marginBottom: "2rem",
          }}
        >
          ⚠ This is a hackathon prototype using synthetic demonstration data.
          Not an official government service.
        </div>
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
              padding: "0.75rem 1.5rem",
              background: "var(--color-primary)",
              color: "#fff",
              borderRadius: "0.375rem",
              textDecoration: "none",
              fontWeight: 600,
              fontSize: "1rem",
            }}
          >
            File a Complaint
          </Link>
          <Link
            to="/citizen"
            style={{
              padding: "0.75rem 1.5rem",
              background: "var(--color-surface)",
              color: "var(--color-primary)",
              border: "1px solid var(--color-primary)",
              borderRadius: "0.375rem",
              textDecoration: "none",
              fontWeight: 600,
              fontSize: "1rem",
            }}
          >
            Track Your Complaint
          </Link>
          <Link
            to="/transparency"
            style={{
              padding: "0.75rem 1.5rem",
              background: "var(--color-surface)",
              color: "var(--color-text-primary)",
              border: "1px solid var(--color-border)",
              borderRadius: "0.375rem",
              textDecoration: "none",
              fontWeight: 600,
              fontSize: "1rem",
            }}
          >
            View Transparency Data
          </Link>
        </div>
      </section>

      {/* How to report */}
      <section style={{ marginBottom: "3rem" }}>
        <h2
          style={{
            fontSize: "1.375rem",
            fontWeight: 700,
            color: "var(--color-text-primary)",
            marginBottom: "1.5rem",
          }}
        >
          How to report a problem
        </h2>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(16rem, 1fr))",
            gap: "1rem",
          }}
        >
          <div
            style={{
              background: "var(--color-surface)",
              border: "1px solid var(--color-border)",
              borderRadius: "0.5rem",
              padding: "1.25rem",
            }}
          >
            <h3 style={{ fontWeight: 700, marginBottom: "0.5rem" }}>Web App</h3>
            <p
              style={{
                fontSize: "0.875rem",
                color: "var(--color-text-secondary)",
                marginBottom: "0.75rem",
              }}
            >
              File and track complaints via the online portal.
            </p>
            <Link
              to="/citizen"
              style={{
                fontSize: "0.875rem",
                color: "var(--color-primary)",
                fontWeight: 600,
                textDecoration: "none",
              }}
            >
              Open Web App →
            </Link>
          </div>
          <div
            style={{
              background: "var(--color-surface)",
              border: "1px solid var(--color-border)",
              borderRadius: "0.5rem",
              padding: "1.25rem",
            }}
          >
            <h3 style={{ fontWeight: 700, marginBottom: "0.5rem" }}>
              Phone (IVR)
            </h3>
            <p
              style={{
                fontSize: "0.875rem",
                color: "var(--color-text-secondary)",
              }}
            >
              Service not configured — simulated only.
            </p>
          </div>
          <div
            style={{
              background: "var(--color-surface)",
              border: "1px solid var(--color-border)",
              borderRadius: "0.5rem",
              padding: "1.25rem",
            }}
          >
            <h3 style={{ fontWeight: 700, marginBottom: "0.5rem" }}>
              WhatsApp
            </h3>
            <p
              style={{
                fontSize: "0.875rem",
                color: "var(--color-text-secondary)",
              }}
            >
              Service not configured — simulated only.
            </p>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section style={{ marginBottom: "3rem" }}>
        <h2
          style={{
            fontSize: "1.375rem",
            fontWeight: 700,
            color: "var(--color-text-primary)",
            marginBottom: "1.5rem",
          }}
        >
          How it works
        </h2>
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
          {[
            {
              n: 1,
              title: "Intake",
              desc: "Your complaint is received via web, phone, or WhatsApp.",
            },
            {
              n: 2,
              title: "AI Classification",
              desc: "The AI agent categorises the issue and assigns it to the right department.",
            },
            {
              n: 3,
              title: "Policy Check",
              desc: "Automated policy rules determine priority and SLA deadlines.",
            },
            {
              n: 4,
              title: "Department Work",
              desc: "The assigned department officer resolves the issue on the ground.",
            },
            {
              n: 5,
              title: "Citizen Confirmation",
              desc: "You confirm resolution — or reopen if the issue is not resolved.",
            },
          ].map(({ n, title, desc }) => (
            <li
              key={n}
              style={{
                flex: "1 1 14rem",
                background: "var(--color-surface)",
                border: "1px solid var(--color-border)",
                borderRadius: "0.5rem",
                padding: "1rem",
              }}
            >
              <div
                style={{
                  width: "2rem",
                  height: "2rem",
                  borderRadius: "50%",
                  background: "var(--color-primary)",
                  color: "#fff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: 700,
                  fontSize: "0.875rem",
                  marginBottom: "0.5rem",
                }}
              >
                {n}
              </div>
              <h3 style={{ fontWeight: 700, marginBottom: "0.25rem" }}>
                {title}
              </h3>
              <p
                style={{
                  fontSize: "0.875rem",
                  color: "var(--color-text-secondary)",
                }}
              >
                {desc}
              </p>
            </li>
          ))}
        </ol>
      </section>

      {/* AI and Human Oversight */}
      <section
        style={{
          background: "var(--color-surface)",
          border: "1px solid var(--color-border)",
          borderRadius: "0.5rem",
          padding: "1.5rem",
          marginBottom: "3rem",
        }}
      >
        <h2
          style={{
            fontSize: "1.25rem",
            fontWeight: 700,
            color: "var(--color-text-primary)",
            marginBottom: "0.75rem",
          }}
        >
          AI and Human Oversight
        </h2>
        <p style={{ color: "var(--color-text-secondary)", lineHeight: 1.6 }}>
          The AI agents in this system make recommendations — they classify
          complaints, suggest priorities, and propose resolutions. Human
          officers review and approve all decisions for sensitive cases. No
          complaint is closed without either citizen confirmation or a human
          review override. The system is designed to assist government staff,
          not replace their judgment.
        </p>
      </section>
    </div>
  );
}
