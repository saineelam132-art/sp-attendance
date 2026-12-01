import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import QRCode from "qrcode";
import { createAdminClient } from "../supabase/admin";
import type { LetterDoc } from "./types";

/**
 * Pictures a letter needs, loaded on the server:
 *   • the college banner (public/gvp-banner.png)
 *   • a QR code pointing to the public verification page
 *   • any signature images (from the private "signatures" bucket)
 */
export interface LetterAssets {
  banner: Buffer;
  qr: Buffer;
  verifyUrl: string;
  /** signature path → image */
  signatures: Record<string, { data: Buffer; format: "png" | "jpg" }>;
}

export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/+$/, "");
}

export function verifyUrlFor(referenceNo: string): string {
  return `${siteUrl()}/verify/${encodeURIComponent(referenceNo)}`;
}

let bannerCache: Buffer | null = null;

export async function loadLetterAssets(doc: LetterDoc): Promise<LetterAssets> {
  bannerCache ??= await readFile(path.join(process.cwd(), "public", "gvp-banner.png"));
  const verifyUrl = verifyUrlFor(doc.referenceNo);
  const qr = await QRCode.toBuffer(verifyUrl, { type: "png", width: 300, margin: 1, errorCorrectionLevel: "M" });

  const signatures: LetterAssets["signatures"] = {};
  const paths = [...new Set(doc.signatures.map((s) => s.imagePath).filter((p): p is string => Boolean(p)))];
  if (paths.length > 0) {
    const storage = createAdminClient().storage.from("signatures");
    await Promise.all(
      paths.map(async (p) => {
        const { data } = await storage.download(p);
        if (data) {
          signatures[p] = { data: Buffer.from(await data.arrayBuffer()), format: p.endsWith(".png") ? "png" : "jpg" };
        }
      }),
    );
  }
  return { banner: bannerCache, qr, verifyUrl, signatures };
}
