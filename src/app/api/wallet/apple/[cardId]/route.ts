import { getWalletCard } from "@/lib/cards";
import { buildApplePass, isAppleWalletConfigured } from "@/lib/wallet/apple";

export async function GET(_request: Request, ctx: RouteContext<"/api/wallet/apple/[cardId]">) {
  if (!isAppleWalletConfigured()) {
    return Response.json(
      { error: "Apple Wallet is not configured. Set the APPLE_* environment variables." },
      { status: 501 },
    );
  }

  const { cardId } = await ctx.params;
  const card = await getWalletCard(cardId);
  if (!card) {
    return Response.json({ error: "Card not found." }, { status: 404 });
  }

  const pass = buildApplePass(card);
  return new Response(new Uint8Array(pass), {
    headers: {
      "Content-Type": "application/vnd.apple.pkpass",
      "Content-Disposition": `attachment; filename="card-${card.id}.pkpass"`,
      "Cache-Control": "no-store",
    },
  });
}
