import "server-only";
import { PKPass } from "passkit-generator";
import type { WalletCard } from "@/lib/types";
import { ICON_1X, ICON_2X, ICON_3X } from "./icons";

const REQUIRED_ENV = [
  "APPLE_PASS_TYPE_IDENTIFIER",
  "APPLE_TEAM_ID",
  "APPLE_WWDR_CERT_BASE64",
  "APPLE_SIGNER_CERT_BASE64",
  "APPLE_SIGNER_KEY_BASE64",
] as const;

export function isAppleWalletConfigured() {
  return REQUIRED_ENV.every((name) => Boolean(process.env[name]));
}

function hexToRgb(hex: string) {
  const value = parseInt(hex.slice(1), 16);
  return `rgb(${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255})`;
}

const decode = (name: string) => Buffer.from(process.env[name]!, "base64");

export function buildApplePass(card: WalletCard): Buffer {
  const { template } = card;

  const pass = new PKPass(
    {
      "icon.png": Buffer.from(ICON_1X, "base64"),
      "icon@2x.png": Buffer.from(ICON_2X, "base64"),
      "icon@3x.png": Buffer.from(ICON_3X, "base64"),
    },
    {
      wwdr: decode("APPLE_WWDR_CERT_BASE64"),
      signerCert: decode("APPLE_SIGNER_CERT_BASE64"),
      signerKey: decode("APPLE_SIGNER_KEY_BASE64"),
      signerKeyPassphrase: process.env.APPLE_SIGNER_KEY_PASSPHRASE || undefined,
    },
    {
      formatVersion: 1,
      passTypeIdentifier: process.env.APPLE_PASS_TYPE_IDENTIFIER!,
      teamIdentifier: process.env.APPLE_TEAM_ID!,
      serialNumber: card.id,
      organizationName: template.business_name,
      description: template.name,
      logoText: template.business_name,
      backgroundColor: hexToRgb(template.background_color),
      foregroundColor: hexToRgb(template.foreground_color),
      labelColor: hexToRgb(template.label_color),
    },
  );

  pass.type = "storeCard";
  pass.primaryFields.push({
    key: "stamps",
    label: "STAMPS",
    value: `${card.stamps} / ${template.stamps_required}`,
  });
  pass.secondaryFields.push(
    { key: "holder", label: "MEMBER", value: card.holderName },
    { key: "reward", label: "REWARD", value: template.reward_description },
  );
  pass.backFields.push(
    { key: "program", label: "Program", value: template.name },
    ...(template.description
      ? [{ key: "details", label: "Details", value: template.description }]
      : []),
    { key: "redeemed", label: "Rewards redeemed", value: String(card.rewards_redeemed) },
  );
  pass.setBarcodes({
    message: card.id,
    format: "PKBarcodeFormatQR",
    messageEncoding: "iso-8859-1",
  });

  return pass.getAsBuffer();
}
