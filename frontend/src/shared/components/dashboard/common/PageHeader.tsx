import { Link } from "react-router-dom";

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  backPath?: string;
}

export function PageHeader({ title, subtitle, backPath }: PageHeaderProps) {
  return (
    <div style={{ marginBottom: "1.5rem" }}>
      {backPath && (
        <Link
          to={backPath}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "0.25rem",
            fontSize: "0.875rem",
            color: "var(--color-primary)",
            textDecoration: "none",
            marginBottom: "0.5rem",
          }}
          aria-label="Go back"
        >
          ← Back
        </Link>
      )}
      <h1
        style={{
          fontSize: "1.5rem",
          fontWeight: 700,
          color: "var(--color-text-primary)",
          margin: 0,
        }}
      >
        {title}
      </h1>
      {subtitle && (
        <p
          style={{
            marginTop: "0.25rem",
            fontSize: "0.875rem",
            color: "var(--color-text-secondary)",
          }}
        >
          {subtitle}
        </p>
      )}
    </div>
  );
}
