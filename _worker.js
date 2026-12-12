const RECAPP_ORIGIN = "https://meeting-notes-cloudflare.pages.dev";
const READER_ORIGIN = "https://reader-hub-cloudflare.pages.dev";
// Google Drive sign-in and its saved session live on the Vercel copy of The Book Nook.
const READER_AUTH_ORIGIN = "https://reader-hub-rust.vercel.app";
const READER_AUTH_PATHS = new Set(["/api/gdrive-token", "/api/gdrive-auth-logout"]);
const PASS_REQUEST_HEADERS = ["accept", "accept-encoding", "accept-language", "authorization", "content-type", "cookie", "origin", "range", "if-none-match", "if-modified-since"];

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // The original Vercel deployment keeps ownership of its serverless API.
    // Do not expose those source files from the Cloudflare Pages static copy.
    if (url.pathname === "/api" || url.pathname.startsWith("/api/")) {
      return new Response("Not found", {
        status: 404,
        headers: { "content-type": "text/plain; charset=utf-8" }
      });
    }

    // Recapp runs from this address (not its own) so Safari keeps its saved
    // meetings: storage inside another site's frame is wiped when the app closes.
    if (url.pathname === "/recapp") {
      return Response.redirect(url.origin + "/recapp/" + url.search, 301);
    }
    if (url.pathname.startsWith("/recapp/")) {
      const target = new URL(url.pathname.slice("/recapp".length) + url.search, RECAPP_ORIGIN);
      // A path like /recapp//other.site/ would resolve to another site; never proxy that.
      if (target.origin !== RECAPP_ORIGIN) return new Response("Bad request", { status: 400 });
      const upstream = await fetch(target, {
        method: request.method === "HEAD" ? "HEAD" : "GET",
        headers: { accept: request.headers.get("accept") || "*/*", "accept-encoding": request.headers.get("accept-encoding") || "" },
        redirect: "manual"
      });
      const headers = new Headers(upstream.headers);
      const location = headers.get("location");
      if (location) {
        const to = new URL(location, RECAPP_ORIGIN);
        if (to.origin === RECAPP_ORIGIN) headers.set("location", "/recapp" + to.pathname + to.search);
      }
      return new Response(upstream.body, { status: upstream.status, statusText: upstream.statusText, headers });
    }

    // The Book Nook runs from this address for the same reason as Recapp, and also so
    // its Google Drive session cookie belongs to this address (Safari blocks it otherwise).
    if (url.pathname === "/reader") {
      return Response.redirect(url.origin + "/reader/" + url.search, 301);
    }
    if (url.pathname.startsWith("/reader/")) {
      const path = url.pathname.slice("/reader".length);
      const upstreamOrigin = READER_AUTH_PATHS.has(path) ? READER_AUTH_ORIGIN : READER_ORIGIN;
      const headers = new Headers();
      for (const name of PASS_REQUEST_HEADERS) {
        const value = request.headers.get(name);
        if (value) headers.set(name, value);
      }
      const hasBody = !["GET", "HEAD"].includes(request.method);
      const target = new URL(path + url.search, upstreamOrigin);
      // A path like /reader//other.site/ would resolve to another site. Never send
      // this site's cookies or sign-in headers anywhere but The Book Nook.
      if (target.origin !== upstreamOrigin) return new Response("Bad request", { status: 400 });
      const upstream = await fetch(target, {
        method: request.method,
        headers,
        body: hasBody ? request.body : undefined,
        redirect: "manual"
      });
      const outHeaders = new Headers(upstream.headers);
      const location = outHeaders.get("location");
      if (location) {
        const to = new URL(location, upstreamOrigin);
        if (to.origin === upstreamOrigin) outHeaders.set("location", "/reader" + to.pathname + to.search + to.hash);
      }
      return new Response(upstream.body, { status: upstream.status, statusText: upstream.statusText, headers: outHeaders });
    }

    return env.ASSETS.fetch(request);
  }
};
