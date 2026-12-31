import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import "./shared/styles/global.css";
import { DevRoleProvider } from "./shared/auth/DevRoleContext";

createRoot(document.getElementById("root")!).render(
  <BrowserRouter>
    <DevRoleProvider>
      <App />
    </DevRoleProvider>
  </BrowserRouter>,
);
