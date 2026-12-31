// Serves FDE Training at /fde/ on the toolbox's own address. Safari wipes saved data for apps
// framed from another site when the app closes, so the app runs from here to keep progress.
// It reads from the Vercel copy, the one that's live; set FDE_ORIGIN to point it elsewhere.

const DEFAULT_ORIGIN = "https://fde-training-five.vercel.app";

export async function onRequest({ request, env }) {
  const origin = env.FDE_ORIGIN || DEFAULT_ORIGIN;
  const url = new URL(request.url);
  if (url.pathname === "/fde") return Response.redirect(`${url.origin}/fde/${url.search}`, 301);
  if (request.method !== "GET" && request.method !== "HEAD") return new Response("Method not allowed", { status: 405 });

  const target = new URL(url.pathname.slice("/fde".length) + url.search, origin);
  const upstream = await fetch(target, {
    method: request.method,
    headers: { accept: request.headers.get("accept") || "*/*" },
    redirect: "manual",
  });
  const headers = new Headers(upstream.headers);
  const location = headers.get("location");
  if (location) {
    const to = new URL(location, origin);
    if (to.origin === new URL(origin).origin) headers.set("location", `/fde${to.pathname}${to.search}`);
  }
  return new Response(upstream.body, { status: upstream.status, statusText: upstream.statusText, headers });
}
