import { createClient } from "@/lib/supabase/server";

export async function GET() {
  try {
    const supabase = await createClient();

    const { error } = await supabase
      .from("resident_profiles")
      .select("user_id")
      .limit(1);

    if (error) {
      return Response.json({
        connected: false,
        message: "Supabase responded, but the database query failed.",
        error: error.message,
      });
    }

    return Response.json({
      connected: true,
      message: "Supabase connection successful!",
    });
  } catch (error) {
    return Response.json({
      connected: false,
      message: error.message,
    });
  }
}