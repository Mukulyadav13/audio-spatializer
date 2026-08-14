import { neon } from "@neondatabase/serverless";
import type { VercelRequest, VercelResponse } from "@vercel/node";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  const databaseUrl = process.env.DATABASE_URL || process.env.NEON_DATABASE_URL;

  if (!databaseUrl) {
    return res.status(200).json({
      success: false,
      notice: "Neon Postgres (DATABASE_URL) is not configured yet. Using local IndexedDB storage.",
      projects: [],
    });
  }

  try {
    const sql = neon(databaseUrl);

    // Auto-create table if missing
    await sql`
      CREATE TABLE IF NOT EXISTS projects (
        id VARCHAR(255) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        effect_id VARCHAR(100) NOT NULL,
        effect_name VARCHAR(255) NOT NULL,
        slug VARCHAR(255) NOT NULL,
        format VARCHAR(50) DEFAULT 'mp3',
        file_size BIGINT DEFAULT 0,
        audio_url TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `;

    if (req.method === "GET") {
      const rows = await sql`SELECT * FROM projects ORDER BY created_at DESC LIMIT 50;`;
      return res.status(200).json({ success: true, projects: rows });
    }

    if (req.method === "POST") {
      const { id, name, effectId, effectName, slug, format, fileSize, audioUrl } = req.body || {};
      if (!id || !name) {
        return res.status(400).json({ error: "Missing required fields (id, name)" });
      }

      const rows = await sql`
        INSERT INTO projects (id, name, effect_id, effect_name, slug, format, file_size, audio_url)
        VALUES (${id}, ${name}, ${effectId || "custom"}, ${effectName || "Custom"}, ${slug || "audio"}, ${format || "mp3"}, ${fileSize || 0}, ${audioUrl || ""})
        ON CONFLICT (id) DO UPDATE SET
          name = EXCLUDED.name,
          effect_id = EXCLUDED.effect_id,
          effect_name = EXCLUDED.effect_name,
          slug = EXCLUDED.slug,
          format = EXCLUDED.format,
          file_size = EXCLUDED.file_size,
          audio_url = EXCLUDED.audio_url
        RETURNING *;
      `;
      return res.status(200).json({ success: true, project: rows[0] });
    }

    if (req.method === "DELETE") {
      const { id } = req.query;
      if (id) {
        await sql`DELETE FROM projects WHERE id = ${String(id)};`;
      } else {
        await sql`DELETE FROM projects;`;
      }
      return res.status(200).json({ success: true });
    }

    return res.status(405).json({ error: "Method not allowed" });
  } catch (err: any) {
    console.error("Neon DB error:", err);
    return res.status(500).json({ error: err?.message || "Internal server error" });
  }
}
