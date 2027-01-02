// Serves Sub-agent Tree at /agents/ on the toolbox's own address. Safari wipes saved data for apps
// framed from another site when the app closes, so the app runs from here to keep you signed in.
// It reads from the Vercel copy, the one that's live; set SUBAGENTS_ORIGIN to point it elsewhere.

const DEFAULT_ORIGIN = "https://subagent-tree.vercel.app";

export async function onRequest({ request, env }) {
  const origin = env.SUBAGENTS_ORIGIN || DEFAULT_ORIGIN;
  const url = new URL(request.url);
  if (url.pathname === "/agents") return Response.redirect(`${url.origin}/agents/${url.search}`, 301);
  if (request.method !== "GET" && request.method !== "HEAD") return new Response("Method not allowed", { status: 405 });

  // Set the path on a fixed address. Joining them as text would let "//other.site/page" pick the site.
  const at = base => { const to = new URL(base); to.pathname = url.pathname.slice("/agents".length) || "/"; to.search = url.search; return to; };
  const upstream = await fetch(at(origin), {
    method: request.method,
    headers: { accept: request.headers.get("accept") || "*/*" },
    redirect: "manual",
  });
  const headers = new Headers(upstream.headers);
  const location = headers.get("location");
  if (location) {
    const to = new URL(location, origin);
    if (to.origin === new URL(origin).origin) headers.set("location", `/agents${to.pathname}${to.search}`);
  }
  return new Response(upstream.body, { status: upstream.status, statusText: upstream.statusText, headers });
}
