import { NextResponse, type NextRequest } from "next/server";
import { getWalletCard } from "@/lib/cards";
import { buildGoogleSaveUrl, isGoogleWalletConfigured } from "@/lib/wallet/google";

export async function GET(request: NextRequest, ctx: RouteContext<"/api/wallet/google/[cardId]">) {
  if (!isGoogleWalletConfigured()) {
    return Response.json(
      { error: "Google Wallet is not configured. Set the GOOGLE_WALLET_* environment variables." },
      { status: 501 },
    );
  }

  const { cardId } = await ctx.params;
  const card = await getWalletCard(cardId);
  if (!card) {
    return Response.json({ error: "Card not found." }, { status: 404 });
  }

  return NextResponse.redirect(await buildGoogleSaveUrl(card, request.nextUrl.origin));
}
