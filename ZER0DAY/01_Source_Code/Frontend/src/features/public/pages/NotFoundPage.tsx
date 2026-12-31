import { Link } from "react-router-dom";

export function NotFoundPage() {
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "2rem",
        background: "var(--color-page-bg)",
        textAlign: "center",
      }}
    >
      <p
        style={{
          fontSize: "5rem",
          fontWeight: 800,
          color: "var(--color-border)",
          lineHeight: 1,
          marginBottom: "0.5rem",
        }}
      >
        404
      </p>
      <h1
        style={{
          fontSize: "1.5rem",
          fontWeight: 700,
          color: "var(--color-text-primary)",
          marginBottom: "0.75rem",
        }}
      >
        Page not found
      </h1>
      <p
        style={{
          color: "var(--color-text-secondary)",
          marginBottom: "1.5rem",
          maxWidth: "24rem",
        }}
      >
        The page you are looking for does not exist or has been moved.
      </p>
      <Link
        to="/"
        style={{
          padding: "0.625rem 1.25rem",
          background: "var(--color-primary)",
          color: "#fff",
          borderRadius: "0.375rem",
          textDecoration: "none",
          fontWeight: 600,
          fontSize: "0.9375rem",
        }}
      >
        Go back home
      </Link>
    </div>
  );
}
