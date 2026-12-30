import { LandingPage } from "./pages/LandingPage";
import { TransparencyPage } from "./pages/TransparencyPage";
import { PublicIssuesPage } from "./pages/PublicIssuesPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { PublicLayout } from "./components/PublicLayout";

export const publicRoutes = [
  {
    path: "/",
    element: (
      <PublicLayout>
        <LandingPage />
      </PublicLayout>
    ),
  },
  {
    path: "/transparency",
    element: (
      <PublicLayout>
        <TransparencyPage />
      </PublicLayout>
    ),
  },
  {
    path: "/public/issues",
    element: (
      <PublicLayout>
        <PublicIssuesPage />
      </PublicLayout>
    ),
  },
  { path: "*", element: <NotFoundPage /> },
];
