// Serves Pipkin at /pipkin/ on the toolbox's own address. Safari wipes saved
// data for apps framed from another site when the app closes, so Pipkin has
// to run from here to keep lesson progress.
// It reads from the Vercel copy until pipkin-cloudflare is live; then change DEFAULT_ORIGIN.

const DEFAULT_ORIGIN = "https://pipkin-gray.vercel.app";

export async function onRequest({ request, env }) {
  const origin = env.PIPKIN_ORIGIN || DEFAULT_ORIGIN;
  const url = new URL(request.url);
  if (url.pathname === "/pipkin") return Response.redirect(`${url.origin}/pipkin/${url.search}`, 301);
  if (request.method !== "GET" && request.method !== "HEAD") return new Response("Method not allowed", { status: 405 });

  const target = new URL(url.pathname.slice("/pipkin".length) + url.search, origin);
  const upstream = await fetch(target, {
    method: request.method,
    headers: { accept: request.headers.get("accept") || "*/*" },
    redirect: "manual",
  });
  const headers = new Headers(upstream.headers);
  const location = headers.get("location");
  if (location) {
    const to = new URL(location, origin);
    if (to.origin === new URL(origin).origin) headers.set("location", `/pipkin${to.pathname}${to.search}`);
  }
  return new Response(upstream.body, { status: upstream.status, statusText: upstream.statusText, headers });
}
