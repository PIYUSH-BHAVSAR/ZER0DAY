import { LandingPage } from "./pages/LandingPage";
import { TransparencyPage } from "./pages/TransparencyPage";
import { PublicIssuesPage } from "./pages/PublicIssuesPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { PublicLayout } from "./components/PublicLayout";
import { liveMode } from "../../shared/LivePanel";
import { PublicNoticeBoard } from "./pages/PublicNoticeBoard";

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
        {liveMode ? <PublicNoticeBoard /> : <TransparencyPage />}
      </PublicLayout>
    ),
  },
  {
    path: "/public/issues",
    element: (
      <PublicLayout>
        {liveMode ? <PublicNoticeBoard /> : <PublicIssuesPage />}
      </PublicLayout>
    ),
  },
  { path: "*", element: <NotFoundPage /> },
];
