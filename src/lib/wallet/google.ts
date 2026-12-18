import "server-only";
import { SignJWT, importPKCS8 } from "jose";
import type { WalletCard } from "@/lib/types";

const REQUIRED_ENV = [
  "GOOGLE_WALLET_ISSUER_ID",
  "GOOGLE_WALLET_SERVICE_ACCOUNT_EMAIL",
  "GOOGLE_WALLET_PRIVATE_KEY",
] as const;

export function isGoogleWalletConfigured() {
  return REQUIRED_ENV.every((name) => Boolean(process.env[name]));
}

const text = (value: string) => ({ defaultValue: { language: "en-US", value } });

// Class and object ids only allow alphanumerics, ".", "_" and "-".
const toId = (issuerId: string, suffix: string) => `${issuerId}.${suffix.replace(/[^\w.-]/g, "_")}`;

const API_URL = "https://walletobjects.googleapis.com/walletobjects/v1";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
// Google recommends keeping save links under 1800 characters; longer ones can get truncated.
const MAX_SAVE_URL_LENGTH = 1800;

const getPrivateKey = () =>
  importPKCS8(process.env.GOOGLE_WALLET_PRIVATE_KEY!.replace(/\\n/g, "\n"), "RS256");

async function getAccessToken(): Promise<string> {
  const email = process.env.GOOGLE_WALLET_SERVICE_ACCOUNT_EMAIL!;
  const assertion = await new SignJWT({
    scope: "https://www.googleapis.com/auth/wallet_object.issuer",
  })
    .setProtectedHeader({ alg: "RS256", typ: "JWT" })
    .setIssuer(email)
    .setAudience(TOKEN_URL)
    .setIssuedAt()
    .setExpirationTime("5m")
    .sign(await getPrivateKey());
  const response = await fetch(TOKEN_URL, {
    method: "POST",
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });
  if (!response.ok) throw new Error(`Google token request failed: ${response.status}`);
  return (await response.json()).access_token;
}

// Creates the resource. An existing class is left untouched; an existing object gets the app's
// fields patched so settings made elsewhere (e.g. in the Google Wallet console) are kept.
async function upsert(kind: "genericClass" | "genericObject", resource: { id: string }) {
  const headers = {
    authorization: `Bearer ${await getAccessToken()}`,
    "content-type": "application/json",
  };
  const body = JSON.stringify(resource);
  let response = await fetch(`${API_URL}/${kind}`, { method: "POST", headers, body });
  if (response.status === 409) {
    if (kind === "genericClass") return;
    response = await fetch(`${API_URL}/${kind}/${resource.id}`, { method: "PATCH", headers, body });
  }
  if (!response.ok) throw new Error(`Google Wallet ${kind} upsert failed: ${response.status}`);
}

async function signSaveUrl(origin: string, payload: object): Promise<string> {
  const token = await new SignJWT({
    iss: process.env.GOOGLE_WALLET_SERVICE_ACCOUNT_EMAIL!,
    aud: "google",
    typ: "savetowallet",
    origins: [origin],
    payload,
  })
    .setProtectedHeader({ alg: "RS256", typ: "JWT" })
    .setIssuedAt()
    .sign(await getPrivateKey());
  return `https://pay.google.com/gp/v/save/${token}`;
}

function buildGenericResources(issuerId: string, card: WalletCard) {
  const { template } = card;
  const genericClass = { id: toId(issuerId, `template_${template.id}`) };
  const genericObject = {
    id: toId(issuerId, `card_${card.id}`),
    classId: genericClass.id,
    state: "ACTIVE",
    hexBackgroundColor: template.background_color,
    cardTitle: text(template.business_name),
    subheader: text("Member"),
    header: text(card.holderName),
    textModulesData: [
      { id: "stamps", header: "Stamps", body: `${card.stamps} / ${template.stamps_required}` },
      { id: "reward", header: "Reward", body: template.reward_description },
      { id: "program", header: "Program", body: template.name },
      { id: "redeemed", header: "Rewards redeemed", body: String(card.rewards_redeemed) },
    ],
    barcode: { type: "QR_CODE", value: card.id },
  };
  return { genericClass, genericObject };
}

// Builds a "Save to Google Wallet" link. The signed JWT normally carries the whole pass, so
// Google creates it on first save. When that makes the link too long, the pass is created
// through the REST API first and the JWT only references it by id.
export async function buildGoogleSaveUrl(card: WalletCard, origin: string): Promise<string> {
  const issuerId = process.env.GOOGLE_WALLET_ISSUER_ID!;
  const { genericClass, genericObject } = buildGenericResources(issuerId, card);

  const url = await signSaveUrl(origin, {
    genericClasses: [genericClass],
    genericObjects: [genericObject],
  });
  if (url.length <= MAX_SAVE_URL_LENGTH) return url;

  await upsert("genericClass", genericClass);
  await upsert("genericObject", genericObject);
  return signSaveUrl(origin, {
    genericObjects: [{ id: genericObject.id, classId: genericClass.id }],
  });
}

export type GoogleWalletSyncStatus = "synced" | "not_configured" | "not_saved" | "failed";

// Pushes updated stamp/reward counts to an already-saved Google Wallet pass without failing the
// stamp operation if the customer has not saved the pass yet or Google's API is unreachable.
export async function syncGoogleWalletCard(card: WalletCard): Promise<GoogleWalletSyncStatus> {
  if (!isGoogleWalletConfigured()) return "not_configured";

  try {
    const issuerId = process.env.GOOGLE_WALLET_ISSUER_ID!;
    const { genericObject } = buildGenericResources(issuerId, card);
    const response = await fetch(`${API_URL}/genericObject/${genericObject.id}`, {
      method: "PATCH",
      headers: {
        authorization: `Bearer ${await getAccessToken()}`,
        "content-type": "application/json",
      },
      body: JSON.stringify(genericObject),
    });
    if (response.status === 404) return "not_saved";
    return response.ok ? "synced" : "failed";
  } catch {
    return "failed";
  }
}
