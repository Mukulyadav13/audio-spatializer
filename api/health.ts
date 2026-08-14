import { neon } from "@neondatabase/serverless";
import type { VercelRequest, VercelResponse } from "@vercel/node";

export default async function handler(_req: VercelRequest, res: VercelResponse) {
  const databaseUrl = process.env.DATABASE_URL || process.env.NEON_DATABASE_URL;

  if (!databaseUrl) {
    return res.status(200).json({
      status: "ok",
      database: "not_configured",
      message: "Vercel deployment active. Add DATABASE_URL to Vercel environment variables to connect Neon Postgres.",
    });
  }

  try {
    const sql = neon(databaseUrl);
    const result = await sql`SELECT NOW() as current_time, VERSION() as version;`;
    return res.status(200).json({
      status: "ok",
      database: "connected",
      neon: result[0],
    });
  } catch (err: any) {
    return res.status(500).json({
      status: "error",
      database: "connection_failed",
      error: err?.message,
    });
  }
}
