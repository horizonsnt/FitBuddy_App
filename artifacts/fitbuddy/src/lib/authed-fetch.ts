export const API_BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

export type GetToken = () => Promise<string | null>;

export async function authedFetch(
  url: string,
  init: RequestInit,
  getToken: GetToken,
): Promise<Response> {
  const token = await getToken().catch(() => null);
  const headers = new Headers(init.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  return fetch(url, { ...init, headers, credentials: "include" });
}
