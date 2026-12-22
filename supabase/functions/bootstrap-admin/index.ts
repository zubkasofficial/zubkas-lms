Deno.serve(async () => {
  return new Response(
    JSON.stringify({ error: "This function is deprecated. Bootstrap is handled by project setup." }),
    { status: 410, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey" } },
  );
});
