import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

export const BRAND_ASSETS_BUCKET = "brand-assets";
export const GENERATED_ASSETS_BUCKET = "generated-assets";

/**
 * Uploads a generated asset (graphic, PDF, CSV, ZIP) to the private
 * generated-assets bucket, path-scoped by user id so the storage RLS
 * policy in supabase/migrations/0001_init.sql applies.
 */
export async function uploadGeneratedAsset(
  userId: string,
  campaignId: string,
  fileName: string,
  content: Buffer | string,
  contentType: string
): Promise<string> {
  const admin = createAdminClient();
  const path = `${userId}/${campaignId}/${fileName}`;

  const { error } = await admin.storage.from(GENERATED_ASSETS_BUCKET).upload(path, content, {
    contentType,
    upsert: true,
  });

  if (error) {
    throw new Error(`Failed to upload ${path}: ${error.message}`);
  }

  return path;
}

export async function downloadBrandAsset(storagePath: string): Promise<Buffer | null> {
  const admin = createAdminClient();
  const { data, error } = await admin.storage.from(BRAND_ASSETS_BUCKET).download(storagePath);
  if (error || !data) return null;
  return Buffer.from(await data.arrayBuffer());
}

/** Short-lived signed URL for a private generated asset, for dashboard downloads. */
export async function getGeneratedAssetSignedUrl(storagePath: string, expiresInSeconds = 300) {
  const admin = createAdminClient();
  const { data, error } = await admin.storage
    .from(GENERATED_ASSETS_BUCKET)
    .createSignedUrl(storagePath, expiresInSeconds);
  if (error || !data) return null;
  return data.signedUrl;
}

export async function uploadBrandAsset(
  userId: string,
  businessId: string,
  kind: "logo" | "secondary-logo" | "photo",
  fileName: string,
  content: Buffer,
  contentType: string
): Promise<string> {
  const admin = createAdminClient();
  // Randomized-enough path (kind + original extension only, no user-controlled
  // filename) to avoid path traversal / overwrite surprises.
  const extension = fileName.split(".").pop()?.replace(/[^a-z0-9]/gi, "") || "bin";
  const path = `${userId}/${businessId}/${kind}-${Date.now()}.${extension}`;

  const { error } = await admin.storage.from(BRAND_ASSETS_BUCKET).upload(path, content, {
    contentType,
    upsert: true,
  });

  if (error) {
    throw new Error(`Failed to upload brand asset: ${error.message}`);
  }

  return path;
}
