// Fixed control source owned by this project. Do not accept arbitrary URLs.
Deno.serve(async () => {
  const url = "https://raw.githubusercontent.com/sarthakrathor/hire/main/supabase/functions/hire-phase3a/index.ts";
  const start = performance.now();
  const first = await fetch(url, { signal: AbortSignal.timeout(8000) });
  const body = await first.text();
  const firstMs = Math.round(performance.now() - start);
  const tag = first.headers.get("etag");
  let conditional = null;
  if (tag && first.ok) {
    const next = await fetch(url, {
      headers: { "If-None-Match": tag },
      signal: AbortSignal.timeout(8000),
    });
    conditional = next.status;
    await next.body?.cancel();
  }
  return Response.json({
    http: first.status, conditional, firstMs,
    elapsedMs: Math.round(performance.now() - start),
    valid: first.ok && body.includes("export function fixture"),
    region: Deno.env.get("SB_REGION"),
  });
});
