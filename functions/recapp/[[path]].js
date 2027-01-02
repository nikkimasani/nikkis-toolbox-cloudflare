// Serves Recapp at /recapp/ on the toolbox's own address. Safari wipes saved
// data for apps framed from another site when the app closes, so Recapp has
// to run from here to keep its meetings.
// (A Pages Function, because the build leaves _worker.js out of the deploy.)

const DEFAULT_ORIGIN = "https://meeting-notes-cloudflare.pages.dev";

export async function onRequest({ request, env }) {
  const origin = env.RECAPP_ORIGIN || DEFAULT_ORIGIN;
  const url = new URL(request.url);
  if (url.pathname === "/recapp") return Response.redirect(`${url.origin}/recapp/${url.search}`, 301);
  if (request.method !== "GET" && request.method !== "HEAD") return new Response("Method not allowed", { status: 405 });

  // Set the path on a fixed address. Joining them as text would let "//other.site/page" pick the site.
  const at = base => { const to = new URL(base); to.pathname = url.pathname.slice("/recapp".length) || "/"; to.search = url.search; return to; };
  const upstream = await fetch(at(origin), {
    method: request.method,
    headers: { accept: request.headers.get("accept") || "*/*" },
    redirect: "manual",
  });
  const headers = new Headers(upstream.headers);
  const location = headers.get("location");
  if (location) {
    const to = new URL(location, origin);
    if (to.origin === new URL(origin).origin) headers.set("location", `/recapp${to.pathname}${to.search}`);
  }
  return new Response(upstream.body, { status: upstream.status, statusText: upstream.statusText, headers });
}
