const RECAPP_ORIGIN = "https://meeting-notes-cloudflare.pages.dev";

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
      const target = new URL(RECAPP_ORIGIN); // set the path, never join it: "//other.site" would pick the site
      target.pathname = url.pathname.slice("/recapp".length) || "/";
      target.search = url.search;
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

    return env.ASSETS.fetch(request);
  }
};
