import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

function clientError(message: string) {
  return { error: message };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const supabaseUrl = Deno.env.get("SUPABASE_URL");

    if (!serviceRoleKey || !supabaseUrl) {
      return new Response(
        JSON.stringify(clientError("Server is not configured.")),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const body: unknown = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return new Response(
        JSON.stringify(clientError("Invalid request body.")),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }
    const { pin } = body as Record<string, unknown>;
    if (typeof pin !== "string" || !/^[0-9]{6}$/.test(pin)) {
      return new Response(
        JSON.stringify(clientError("PIN must be exactly 6 digits.")),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // Look the user up by their 6-digit PIN alone (no email required).
    const { data: userId, error: verifyError } = await adminClient.rpc("verify_login_pin", {
      p_pin: pin,
    });
    if (verifyError) {
      return new Response(
        JSON.stringify(clientError("Could not verify the PIN. Try again shortly.")),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }
    if (!userId) {
      return new Response(
        JSON.stringify(clientError("Incorrect PIN.")),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // Fetch the matched user so we can issue a real password session.
    const { data: userData, error: userError } = await adminClient.auth.admin.getUserById(userId);
    if (userError || !userData?.user?.email) {
      return new Response(
        JSON.stringify(clientError("PIN verified, but signing you in failed. Try again.")),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const { data: sessionData, error: sessionError } = await adminClient.auth.admin.generateLink({
      type: "admin",
      email: userData.user.email,
      options: { redirectTo: undefined },
    });
    if (sessionError || !sessionData?.properties) {
      return new Response(
        JSON.stringify(clientError("PIN verified, but signing you in failed. Try again.")),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const { token_hash } = sessionData.properties;
    const anonClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY") ?? "", {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data: signInData, error: signInError } = await anonClient.auth.verifyOTP({
      type: "magiclink",
      token_hash,
    });
    if (signInError || !signInData?.session) {
      return new Response(
        JSON.stringify(clientError("PIN verified, but signing you in failed. Try again.")),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    return new Response(
      JSON.stringify({
        session: signInData.session,
        user: signInData.user,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (err) {
    return new Response(
      JSON.stringify(clientError(err instanceof Error ? err.message : "Unexpected server error.")),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
