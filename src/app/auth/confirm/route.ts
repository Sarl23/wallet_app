import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { extractCardTemplateId, getSafeNextPath } from "@/lib/navigation";
import { createClient } from "@/lib/supabase/server";

// Landing route for Supabase confirmation emails (both PKCE code and token-hash links).
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const destination = getSafeNextPath(searchParams.get("next"));

  const supabase = await createClient();
  let confirmed = false;
  if (code) {
    confirmed = !(await supabase.auth.exchangeCodeForSession(code)).error;
  } else if (tokenHash && type) {
    confirmed = !(await supabase.auth.verifyOtp({ type, token_hash: tokenHash })).error;
  }

  if (confirmed) {
    const templateId = extractCardTemplateId(destination);
    if (templateId) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", user.id)
          .single<{ role: string }>();
        if (profile?.role === "customer") {
          await supabase
            .from("customer_cards")
            .insert({ template_id: templateId, customer_id: user.id });
        }
      }
    }
  }

  return NextResponse.redirect(new URL(confirmed ? destination : "/login", request.url));
}
