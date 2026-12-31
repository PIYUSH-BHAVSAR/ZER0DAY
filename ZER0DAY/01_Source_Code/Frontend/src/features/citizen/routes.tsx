import { CitizenLayout } from "./components/CitizenLayout";
import { Home } from "./pages/Home";
import { Chat } from "./pages/Chat";
import { useMockApi } from "./api/config";
import { CaseStatus } from "./pages/CaseStatus";
import { Track } from "./pages/Track";
import { Login, Profile } from "./pages/Account";

export const citizenRoutes = [
  {
    path: "/citizen",
    element: <CitizenLayout />,
    children: [
      { index: true, element: <Home /> },
      { path: "login", element: <Login /> },
      { path: "chat", element: <Chat /> },
      {
        path: "track",
        element:
          useMockApi || !import.meta.env.VITE_SUPABASE_URL ? (
            <Track />
          ) : (
            <CaseStatus />
          ),
      },
      { path: "profile", element: <Profile /> },
    ],
  },
];
