// Scheduled retry for queued WhatsApp outbound messages.
// Netlify runs this hourly; the drain endpoint requires the drain token.
export const config = {
  schedule: "@hourly",
};

export default async () => {
  const site = process.env.URL || process.env.DEPLOY_PRIME_URL || "";
  const token = process.env.DELIVERY_DRAIN_TOKEN || "";
  if (!site || !token) {
    return new Response("drain: missing site URL or DELIVERY_DRAIN_TOKEN", { status: 500 });
  }
  const res = await fetch(`${site.replace(/\/$/, "")}/api/delivery/drain?limit=20`, {
    method: "POST",
    headers: { "x-drain-token": token },
  });
  const body = await res.text();
  return new Response(body, { status: res.status });
};
