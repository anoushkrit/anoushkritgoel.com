// Worker entry: the visit counter, /api/ask, and the OpenNext app for everything else.
// Plain JS so the type check does not need the build output or Workers types.
import app from "./.open-next/worker.js";
import { ask } from "./ask.js";

export { AskLimiter } from "./ask.js";

/** One instance holds the total. A Durable Object handles requests one at a time. */
export class VisitCounter {
  constructor(state) {
    this.storage = state.storage;
  }

  async fetch(request) {
    let count = (await this.storage.get("count")) ?? 0;
    if (request.method === "POST") await this.storage.put("count", ++count);
    return Response.json({ count });
  }
}

function badge(count) {
  const value = count.toLocaleString("en-US");
  const left = 48;
  const right = 16 + value.length * 7;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${left + right}" height="20" role="img" aria-label="visits: ${value}">
<rect width="${left}" height="20" fill="#161b26"/><rect x="${left}" width="${right}" height="20" fill="#2c4f86"/>
<g fill="#fff" font-family="Verdana,sans-serif" font-size="11" text-anchor="middle"><text x="${left / 2}" y="14">visits</text><text x="${left + right / 2}" y="14">${value}</text></g></svg>`;
}

async function counter(request, env) {
  const stub = env.VISITS.get(env.VISITS.idFromName("site"));
  return (await stub.fetch("https://counter/", { method: request.method })).json();
}

const worker = {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === "/api/visits.svg" && request.method === "GET") {
      const { count } = await counter(request, env);
      // Short cache so the README badge (served through GitHub's image proxy) stays current.
      return new Response(badge(count), {
        headers: { "content-type": "image/svg+xml", "cache-control": "no-cache, max-age=0" },
      });
    }
    if (url.pathname === "/api/visit" && request.method === "POST") {
      // Only count calls made by a page of this site.
      const origin = request.headers.get("origin");
      if (!origin || new URL(origin).host !== url.host) return new Response(null, { status: 403 });
      await counter(request, env);
      return new Response(null, { status: 204 });
    }
    if (url.pathname === "/api/ask" && request.method === "POST") {
      return ask(request, env, (path) => app.fetch(new Request(new URL(path, url)), env, ctx));
    }
    return app.fetch(request, env, ctx);
  },
};

export default worker;
