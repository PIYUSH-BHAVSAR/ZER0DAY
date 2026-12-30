import { mockAdapter } from "./mock";
import { realAdapter } from "./real";
import type { AdminApi } from "./contracts";

export const adminApi: AdminApi =
  import.meta.env.VITE_DASHBOARD_API_MODE === "real"
    ? realAdapter
    : mockAdapter;

export type { AdminApi };
export * from "./contracts";
