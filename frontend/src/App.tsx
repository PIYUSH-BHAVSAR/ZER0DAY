import { useRoutes } from "react-router-dom";
import { routes } from "./app/routes";

export default function App() {
  const page = useRoutes(routes);
  return (
    page ?? (
      <main>
        <p>Page not found</p>
      </main>
    )
  );
}
