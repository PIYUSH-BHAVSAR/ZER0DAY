import { mockAdapter } from "./mock";
import { realAdapter } from "./real";
import type { SuperAdminApi } from "./contracts";

export const superAdminApi: SuperAdminApi =
  import.meta.env.VITE_DASHBOARD_API_MODE === "real"
    ? realAdapter
    : mockAdapter;

export type { SuperAdminApi };
export * from "./contracts";
