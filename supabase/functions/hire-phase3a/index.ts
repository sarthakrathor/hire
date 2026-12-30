// Public synthetic fixture. No database keys, user data or external requests.
export function fixture(request: Request) {
  const step = Number(new URL(request.url).searchParams.get("step"));
  if (request.method !== "GET" || !Number.isInteger(step) || step < 1 || step > 10) {
    return new Response(null, { status: 400 });
  }
  const started = performance.now();
  const revision = step < 4 ? 1 : step < 6 ? 2 : step < 8 ? 3 : 4;
  const etag = '"' + revision + '"';
  const headers = {
    "etag": etag,
    "cache-control": "no-store",
    "x-pilot-region": Deno.env.get("SB_REGION") ?? "unknown",
    "x-pilot-ms": String(performance.now() - started),
  };
  if (step === 3) return new Response(null, { status: 503, headers });
  if (request.headers.get("if-none-match") === etag) {
    return new Response(null, { status: 304, headers });
  }
  return Response.json({
    revision,
    state: revision === 2 ? "withdrawn" : "open",
    expired: revision === 3,
  }, { headers });
}

Deno.serve(fixture);
