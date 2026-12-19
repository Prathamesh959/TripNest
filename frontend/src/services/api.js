import { redirectDocument } from "react-router";

export async function requestJson(path, options = {}) {
  let response;
  try {
    response = await fetch(path, {
      ...options,
      headers: { Accept: "application/json", ...options.headers },
    });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new Error("Couldn’t reach TripNest. Please try again.");
  }
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    const error = new Error(data?.message || "TripNest couldn’t complete the request. Please try again.");
    error.status = response.status;
    throw error;
  }
  return data;
}

export async function loadSession({ request }) {
  const { pathname } = new URL(request.url);
  const page = pathname.replace(/\/$/, "");
  const protectedPage = /^\/(profile|listings\/(new|[a-f\d]{24}\/edit))$/i.test(page);
  const query = protectedPage ? `?returnTo=${encodeURIComponent(page.toLowerCase())}` : "";
  try {
    return await requestJson("/api/session" + query, { signal: request.signal });
  } catch (error) {
    if (error.status === 401) return redirectDocument("/login");
    return null;
  }
}

export function loadListing({ request, params }) {
  return requestJson(`/api/listings/${encodeURIComponent(params.id)}`, { signal: request.signal })
    .catch((error) => ({ missing: error.status === 404 }));
}

export function loadExplore({ request }) {
  const query = new URL(request.url).searchParams;
  const filters = new URLSearchParams();
  for (const key of ["q", "category", "minPrice", "maxPrice", "sort", "page", "limit"]) {
    if (query.get(key)) filters.set(key, query.get(key));
  }
  return requestJson(`/api/listings?${filters}`, { signal: request.signal })
    .catch(error => ({ error: error.message }));
}
