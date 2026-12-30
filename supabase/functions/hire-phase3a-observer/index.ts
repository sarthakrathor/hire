import { createClient } from "npm:@supabase/supabase-js@2";

async function observe() {
  const client = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
  const start = Date.now();
  let connected = false;
  const result = await new Promise<Record<string, unknown>>((resolve) => {
    const timeout = setTimeout(() => resolve({connected, outcome:"timeout"}), 95000);
    client.channel("pilot-" + crypto.randomUUID())
      .on("postgres_changes", {
        event:"INSERT", schema:"public", table:"hire_phase3a_signal"
      }, ({new: row}) => {
        clearTimeout(timeout);
        resolve({connected, revision: row.revision, delivery_ms: Date.now()-Date.parse(row.emitted_at)});
      })
      .subscribe((state) => {
        if (state === "SUBSCRIBED") connected = true;
        if (state === "CHANNEL_ERROR") {
          clearTimeout(timeout);
          resolve({connected, outcome:state});
        }
      });
  });
  await client.removeAllChannels();
  console.log("HIRE_SIGNAL", JSON.stringify({...result, elapsed_ms:Date.now()-start}));
}

Deno.serve(() => {
  EdgeRuntime.waitUntil(observe());
  return new Response("Listening", {status: 202});
});
