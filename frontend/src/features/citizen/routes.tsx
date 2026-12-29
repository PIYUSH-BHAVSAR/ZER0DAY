import { CitizenLayout } from "./components/CitizenLayout";
import { Home } from "./pages/Home";
import { Chat } from "./pages/Chat";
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
      { path: "track", element: <Track /> },
      { path: "profile", element: <Profile /> },
    ],
  },
];
