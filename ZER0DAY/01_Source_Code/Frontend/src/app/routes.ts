import { citizenRoutes } from "../features/citizen/routes";
import { departmentRoutes } from "../features/department/routes";
import { adminRoutes } from "../features/admin/routes";
import { superadminRoutes } from "../features/super-admin/routes";
import { publicRoutes } from "../features/public/routes";
export const routes = [
  ...publicRoutes,
  ...citizenRoutes,
  ...departmentRoutes,
  ...adminRoutes,
  ...superadminRoutes,
];
