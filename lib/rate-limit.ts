import { createHash } from "node:crypto";
import { getDatabase } from "@/lib/mongodb";

let expiryIndex: Promise<string> | undefined;

export async function rateLimit(request: Request, scope: string, limit: number, windowMs: number) {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim();
  const address = request.headers.get("x-real-ip") || forwarded || "unknown";
  const key = createHash("sha256").update(`${scope}:${address}`).digest("hex");
  const db = await getDatabase();
  const collection = db.collection<{ _id: string; count: number; expiresAt: Date }>("security_rate_limits");
  expiryIndex ??= collection.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
  await expiryIndex;

  const now = new Date();
  const expiry = new Date(now.getTime() + windowMs);
  const result = await collection.findOneAndUpdate(
    { _id: key },
    [{ $set: {
      count: { $cond: [{ $gt: ["$expiresAt", now] }, { $add: [{ $ifNull: ["$count", 0] }, 1] }, 1] },
      expiresAt: { $cond: [{ $gt: ["$expiresAt", now] }, "$expiresAt", expiry] },
    } }],
    { upsert: true, returnDocument: "after", includeResultMetadata: false },
  );
  return (result?.count ?? 0) > limit;
}
