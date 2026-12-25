// Serves The Book Nook at /reader/ on the toolbox's own address. Google won't
// show its sign-in page inside a frame, so sign-in opens in its own window; the
// tab can only pick that sign-in up when both share this address.

const DEFAULT_ORIGIN = "https://reader-hub-cloudflare.pages.dev";
// Google Drive sessions live on the Vercel copy of The Book Nook.
const AUTH_ORIGIN = "https://reader-hub-rust.vercel.app";
const AUTH_PATHS = new Set(["/api/gdrive-token", "/api/gdrive-auth-logout"]);
const PASS = ["accept", "accept-language", "authorization", "content-type", "origin", "range", "if-none-match", "if-modified-since"];

export async function onRequest({ request, env }) {
  const url = new URL(request.url);
  if (url.pathname === "/reader") return Response.redirect(`${url.origin}/reader/${url.search}`, 301);

  const path = url.pathname.slice("/reader".length);
  const auth = AUTH_PATHS.has(path);
  const origin = new URL(auth ? AUTH_ORIGIN : env.READER_ORIGIN || DEFAULT_ORIGIN).origin;
  const target = new URL(path + url.search, origin);
  // A path like /reader//other.site/ would resolve to another site; never go there.
  if (target.origin !== origin) return new Response("Bad request", { status: 400 });

  const headers = new Headers();
  for (const name of auth ? [...PASS, "cookie"] : PASS) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  const upstream = await fetch(target, {
    method: request.method,
    headers,
    body: request.method === "GET" || request.method === "HEAD" ? undefined : request.body,
    redirect: "manual",
  });
  const out = new Headers(upstream.headers);
  const location = out.get("location");
  if (location) {
    const to = new URL(location, origin);
    if (to.origin === origin) out.set("location", `/reader${to.pathname}${to.search}${to.hash}`);
  }
  return new Response(upstream.body, { status: upstream.status, statusText: upstream.statusText, headers: out });
}
