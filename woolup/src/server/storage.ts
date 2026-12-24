import { randomUUID } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { DeleteObjectCommand, GetObjectCommand, NoSuchKey, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import sharp from "sharp";
import { env } from "@/lib/env";
import { UserError } from "@/lib/errors";

/**
 * Object storage behind one small interface. The bucket stays private: every image is
 * served through /media, which is where access rules live.
 *
 * Keys: "public/<owner>/<uuid>.webp" and "private/<owner>/<uuid>.webp".
 */
const KEY_PATTERN = /^(public|private)\/[a-z0-9-]+\/[a-z0-9-]+\.webp$/;
const LOCAL_ROOT = path.join(process.cwd(), ".data", "uploads");

export const isValidKey = (key: string) => KEY_PATTERN.test(key);
export { mediaUrl } from "@/lib/media";
export const keyOwner = (key: string) => key.split("/")[1] ?? "";

let s3: S3Client | undefined;
function client(): S3Client {
  const { S3_REGION, S3_ENDPOINT, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY, S3_FORCE_PATH_STYLE } = env();
  return (s3 ??= new S3Client({
    region: S3_REGION,
    endpoint: S3_ENDPOINT,
    forcePathStyle: S3_FORCE_PATH_STYLE,
    credentials:
      S3_ACCESS_KEY_ID && S3_SECRET_ACCESS_KEY
        ? { accessKeyId: S3_ACCESS_KEY_ID, secretAccessKey: S3_SECRET_ACCESS_KEY }
        : undefined,
  }));
}

export async function putObject(key: string, body: Buffer): Promise<void> {
  if (!isValidKey(key)) throw new Error(`Invalid storage key: ${key}`);
  const { S3_BUCKET } = env();
  if (S3_BUCKET) {
    await client().send(new PutObjectCommand({ Bucket: S3_BUCKET, Key: key, Body: body, ContentType: "image/webp" }));
    return;
  }
  const file = path.join(LOCAL_ROOT, key);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, body);
}

export async function getObject(key: string): Promise<Uint8Array | null> {
  if (!isValidKey(key)) return null;
  const { S3_BUCKET } = env();
  try {
    if (S3_BUCKET) {
      const result = await client().send(new GetObjectCommand({ Bucket: S3_BUCKET, Key: key }));
      return (await result.Body?.transformToByteArray()) ?? null;
    }
    return await readFile(path.join(LOCAL_ROOT, key));
  } catch (error) {
    if (error instanceof NoSuchKey || (error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

export async function deleteObject(key: string): Promise<void> {
  if (!isValidKey(key)) return;
  const { S3_BUCKET } = env();
  if (S3_BUCKET) await client().send(new DeleteObjectCommand({ Bucket: S3_BUCKET, Key: key }));
  else await rm(path.join(LOCAL_ROOT, key), { force: true });
}

export const MAX_UPLOAD_BYTES = 12 * 1024 * 1024;
const MAX_EDGE = 2200;

/**
 * Decodes and re-encodes every upload. That proves the file really is an image, drops
 * EXIF data (phones embed GPS coordinates) and discards anything appended to the file.
 */
export async function storeImage(input: Buffer, options: { ownerId: string; visibility: "public" | "private" }) {
  if (input.length > MAX_UPLOAD_BYTES) throw new UserError("This photo is larger than 12 MB. Choose a smaller one.");
  let output;
  try {
    const image = sharp(input, { limitInputPixels: 60_000_000, failOn: "error" });
    const { format } = await image.metadata();
    if (!format || !["jpeg", "png", "webp", "heif", "avif"].includes(format)) throw new Error("unsupported");
    output = await image
      .rotate()
      .resize({ width: MAX_EDGE, height: MAX_EDGE, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 84 })
      .toBuffer({ resolveWithObject: true });
  } catch {
    throw new UserError("We couldn't read this file. Use a JPG, PNG or WebP photo.");
  }
  const key = `${options.visibility}/${options.ownerId}/${randomUUID()}.webp`;
  await putObject(key, output.data);
  return { key, width: output.info.width, height: output.info.height };
}
