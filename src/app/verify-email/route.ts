import { NextResponse, type NextRequest } from "next/server";
import { resetTokenSchema } from "@/features/auth/schemas";
import { verifyEmail } from "@/features/auth/server/email-flows";
import { logError } from "@/lib/log";

/**
 * The link in the "Confirm your email" message. Confirms the address, then
 * shows the result on the dashboard (or sign-in, if you're signed out there).
 * If an email scanner opens the link first, that's fine: it only confirms.
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  const token = resetTokenSchema.safeParse(request.nextUrl.searchParams.get("token"));
  let result = "invalid";
  if (token.success) {
    try {
      result = (await verifyEmail(token.data)) ? "confirmed" : "invalid";
    } catch (err) {
      void logError("auth", "email confirmation failed", err);
      result = "error";
    }
  }
  const res = NextResponse.redirect(new URL(`/dashboard?email=${result}`, request.nextUrl));
  res.headers.set("Referrer-Policy", "no-referrer");
  return res;
}
