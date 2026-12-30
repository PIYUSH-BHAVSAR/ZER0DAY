import React from "react";
import { LoadingState } from "./LoadingState";
import { ErrorState } from "./ErrorState";
import { EmptyState } from "./EmptyState";

export interface ColumnDef<T> {
  key: string;
  header: string;
  render?: (item: T) => React.ReactNode;
}

export interface DataTableProps<T> {
  columns: ColumnDef<T>[];
  data: T[];
  loading: boolean;
  error: string | null;
  emptyMessage?: string;
  onRowClick?: (item: T) => void;
}

export function DataTable<T extends object>(
  props: DataTableProps<T>,
): React.ReactElement | null {
  const {
    columns,
    data,
    loading,
    error,
    emptyMessage = "No items found.",
    onRowClick,
  } = props;

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} />;
  if (data.length === 0) return <EmptyState message={emptyMessage} />;

  return (
    <div style={{ overflowX: "auto" }}>
      <table
        style={{
          width: "100%",
          borderCollapse: "collapse",
          fontSize: "0.875rem",
        }}
      >
        <thead>
          <tr
            style={{
              borderBottom: "2px solid var(--color-border)",
              background: "#F8FAFC",
            }}
          >
            {columns.map((col) => (
              <th
                key={col.key}
                scope="col"
                style={{
                  padding: "0.625rem 0.75rem",
                  textAlign: "left",
                  fontWeight: 600,
                  color: "var(--color-text-secondary)",
                  fontSize: "0.75rem",
                  textTransform: "uppercase",
                  letterSpacing: "0.04em",
                  whiteSpace: "nowrap",
                }}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((item, rowIndex) => (
            <tr
              key={rowIndex}
              onClick={onRowClick ? () => onRowClick(item) : undefined}
              style={{
                borderBottom: "1px solid var(--color-border)",
                transition: "background 0.1s",
                cursor: onRowClick ? "pointer" : undefined,
              }}
            >
              {columns.map((col) => (
                <td
                  key={col.key}
                  style={{
                    padding: "0.625rem 0.75rem",
                    color: "var(--color-text-primary)",
                    verticalAlign: "middle",
                  }}
                >
                  {col.render
                    ? col.render(item)
                    : String((item as Record<string, unknown>)[col.key] ?? "—")}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
