import { mockAdapter } from "./mock";
import { realAdapter } from "./real";
import type { DepartmentApi } from "./contracts";

export const departmentApi: DepartmentApi =
  import.meta.env.VITE_DASHBOARD_API_MODE === "real"
    ? realAdapter
    : mockAdapter;

export type { DepartmentApi };
export * from "./contracts";
