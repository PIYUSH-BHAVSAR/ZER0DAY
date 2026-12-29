export async function request(
  path: string,
  init?: RequestInit,
): Promise<Response> {
  const base = import.meta.env.VITE_API_BASE_URL;
  if (!base) throw new Error("Set VITE_API_BASE_URL in frontend/.env");
  const response = await fetch(
    base.replace(/\/$/, "") + "/" + path.replace(/^\//, ""),
    init,
  );
  if (!response.ok)
    throw new Error("API request failed (" + response.status + ")", {
      cause: response,
    });
  return response;
}
