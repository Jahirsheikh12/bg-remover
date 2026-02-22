import {
  DeleteObjectsCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const DEFAULT_SIGNED_URL_TTL_SECONDS = 300;

let client: S3Client | null = null;

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is not configured`);
  }
  return value;
}

function getR2Bucket(): string {
  return requireEnv("R2_BUCKET");
}

function getR2Client(): S3Client {
  if (client) return client;
  const accountId = requireEnv("R2_ACCOUNT_ID");
  const accessKeyId = requireEnv("R2_ACCESS_KEY_ID");
  const secretAccessKey = requireEnv("R2_SECRET_ACCESS_KEY");

  client = new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId, secretAccessKey },
  });
  return client;
}

export function extensionFromFilename(filename: string, fallback = "png"): string {
  const ext = filename.split(".").pop()?.toLowerCase() ?? "";
  return /^[a-z0-9]{1,8}$/.test(ext) ? ext : fallback;
}

export function buildUploadKey(userId: string, jobKey: string, extension: string): string {
  return `uploads/${userId}/${jobKey}/original.${extension}`;
}

export function buildResultKey(userId: string, jobId: string): string {
  return `results/${userId}/${jobId}/result.png`;
}

export async function createSignedUploadUrl(params: {
  key: string;
  contentType: string;
  expiresInSeconds?: number;
}): Promise<string> {
  const command = new PutObjectCommand({
    Bucket: getR2Bucket(),
    Key: params.key,
    ContentType: params.contentType,
  });
  return getSignedUrl(getR2Client(), command, {
    expiresIn: params.expiresInSeconds ?? DEFAULT_SIGNED_URL_TTL_SECONDS,
  });
}

export async function createSignedDownloadUrl(params: {
  key: string;
  expiresInSeconds?: number;
}): Promise<string> {
  const command = new GetObjectCommand({
    Bucket: getR2Bucket(),
    Key: params.key,
  });
  return getSignedUrl(getR2Client(), command, {
    expiresIn: params.expiresInSeconds ?? DEFAULT_SIGNED_URL_TTL_SECONDS,
  });
}

export async function deleteR2Objects(keys: string[]): Promise<void> {
  if (keys.length === 0) return;

  const uniqueKeys = Array.from(new Set(keys));
  const command = new DeleteObjectsCommand({
    Bucket: getR2Bucket(),
    Delete: {
      Objects: uniqueKeys.map((Key) => ({ Key })),
      Quiet: true,
    },
  });
  await getR2Client().send(command);
}

