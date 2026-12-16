import { onRequest as __recapp___path___js_onRequest } from "/home/claude/nikkis-toolbox-cloudflare/functions/recapp/[[path]].js"

export const routes = [
    {
      routePath: "/recapp/:path*",
      mountPath: "/recapp",
      method: "",
      middlewares: [],
      modules: [__recapp___path___js_onRequest],
    },
  ]