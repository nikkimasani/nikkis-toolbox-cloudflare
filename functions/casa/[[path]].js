// Serves Casa at /casa/ on the toolbox's own address. Safari wipes saved data for apps
// framed from another site when the app closes, so Casa runs from here to keep entries.
// It reads from the Cloudflare copy, and from the Vercel copy if that one doesn't answer.

const DEFAULT_ORIGIN = "https://casa-cloudflare.nikkimasani.workers.dev";
const BACKUP_ORIGIN = "https://casa-dun-nu.vercel.app";

export async function onRequest({ request, env }) {
  const origin = env.CASA_ORIGIN || DEFAULT_ORIGIN;
  const url = new URL(request.url);
  if (url.pathname === "/casa") return Response.redirect(`${url.origin}/casa/${url.search}`, 301);
  if (request.method !== "GET" && request.method !== "HEAD") return new Response("Method not allowed", { status: 405 });

  // Set the path on a fixed address. Joining them as text would let "//other.site/page" pick the site.
  const at = base => { const to = new URL(base); to.pathname = url.pathname.slice("/casa".length) || "/"; to.search = url.search; return to; };
  const init = {
    method: request.method,
    headers: { accept: request.headers.get("accept") || "*/*" },
    redirect: "manual",
  };
  let upstream = await fetch(at(origin), init).catch(() => null);
  if (!upstream || upstream.status >= 400) upstream = await fetch(at(BACKUP_ORIGIN), init);
  const headers = new Headers(upstream.headers);
  const location = headers.get("location");
  if (location) {
    const to = new URL(location, origin);
    if (to.origin === new URL(origin).origin) headers.set("location", `/casa${to.pathname}${to.search}`);
  }
  return new Response(upstream.body, { status: upstream.status, statusText: upstream.statusText, headers });
}
