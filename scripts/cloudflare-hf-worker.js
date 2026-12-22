/**
 * Cloudflare Worker Free Reverse Proxy for Roayti (roayti.com / www.roayti.com)
 * Routes custom domain traffic to your Hugging Face Docker Space (100% Free, 16GB RAM, no card required).
 *
 * Setup on Cloudflare Dashboard (Free Plan):
 * 1. Create a Worker in Cloudflare -> paste this code -> replace HF_SPACE_HOST below with your *.hf.space hostname.
 * 2. Deploy the Worker.
 * 3. In Cloudflare Website -> roayti.com -> Workers Routes -> Add Route:
 *    - Route: roayti.com/*      -> select this Worker
 *    - Route: www.roayti.com/*  -> select this Worker
 * 4. Ensure DNS has A record for "@" and "www" pointing to 192.0.2.1 (Proxied / Orange Cloud) if not already set.
 */

const HF_SPACE_HOST = "YOUR_HF_USERNAME-roayti.hf.space";

export default {
  async fetch(request) {
    const incomingUrl = new URL(request.url);
    const targetUrl = new URL(request.url);
    targetUrl.hostname = HF_SPACE_HOST;
    targetUrl.protocol = "https:";
    targetUrl.port = "";

    const headers = new Headers(request.headers);
    headers.set("Host", HF_SPACE_HOST);
    headers.set("X-Forwarded-Host", incomingUrl.host);
    headers.set("X-Forwarded-Proto", "https");

    const init = {
      method: request.method,
      headers,
      redirect: "manual",
    };

    if (request.method !== "GET" && request.method !== "HEAD") {
      init.body = request.body;
    }

    const upstreamResp = await fetch(targetUrl.toString(), init);
    const respHeaders = new Headers(upstreamResp.headers);

    const location = respHeaders.get("location");
    if (location && location.includes(HF_SPACE_HOST)) {
      respHeaders.set("location", location.replace(HF_SPACE_HOST, incomingUrl.host));
    }

    return new Response(upstreamResp.body, {
      status: upstreamResp.status,
      statusText: upstreamResp.statusText,
      headers: respHeaders,
    });
  },
};
