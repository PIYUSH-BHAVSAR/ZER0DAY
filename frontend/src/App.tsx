import { Link, useRoutes } from "react-router-dom";
import { routes } from "./app/routes";
export default function App() {
  const page = useRoutes(routes);
  return (
    <>
      <nav className="flex flex-wrap gap-4 border-b border-slate-200 p-5 text-sm">
        {routes.map(({ path }) => (
          <Link key={path} className="underline" to={path}>
            {path}
          </Link>
        ))}
      </nav>
      {page ?? <main>Page unavailable</main>}
    </>
  );
}
