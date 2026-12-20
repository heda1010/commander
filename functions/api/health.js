
export async function onRequestGet(context) {
  const env = context.env;

  return Response.json({
    status: "Fresco backend online",
    kv_connected: Boolean(env.FRESCO),
    rpc_configured: Boolean(env.RPC_URL),
    mint_configured: Boolean(env.MINT),
    timestamp: new Date().toISOString()
  });
}
