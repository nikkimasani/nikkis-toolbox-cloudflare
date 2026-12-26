// Serves Daybook at /daybook/ on the toolbox's own address. Safari wipes saved data for apps
// framed from another site when the app closes, so Daybook runs from here to keep entries.
// It reads from the Vercel copy until daybook-cloudflare is live; then change DEFAULT_ORIGIN.

const DEFAULT_ORIGIN = "https://daybook-five-amber.vercel.app";

export async function onRequest({ request, env }) {
  const origin = env.DAYBOOK_ORIGIN || DEFAULT_ORIGIN;
  const url = new URL(request.url);
  if (url.pathname === "/daybook") return Response.redirect(`${url.origin}/daybook/${url.search}`, 301);
  if (request.method !== "GET" && request.method !== "HEAD") return new Response("Method not allowed", { status: 405 });

  const target = new URL(url.pathname.slice("/daybook".length) + url.search, origin);
  const upstream = await fetch(target, {
    method: request.method,
    headers: { accept: request.headers.get("accept") || "*/*" },
    redirect: "manual",
  });
  const headers = new Headers(upstream.headers);
  const location = headers.get("location");
  if (location) {
    const to = new URL(location, origin);
    if (to.origin === new URL(origin).origin) headers.set("location", `/daybook${to.pathname}${to.search}`);
  }
  return new Response(upstream.body, { status: upstream.status, statusText: upstream.statusText, headers });
}
