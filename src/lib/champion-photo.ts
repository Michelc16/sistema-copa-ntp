import { db } from "./db";

export function hasDatabaseError(error: unknown, code: string) {
  return error instanceof Error && "code" in error && error.code === code;
}

export async function championPhotoUrl(teamId: string) {
  try {
    const [photo] = await db()<{ photo_id: string }[]>`
      SELECT photo_id FROM champion_photos WHERE team_id = ${teamId}
    `;
    return photo ? `/api/champion-photo/${photo.photo_id}` : null;
  } catch (error) {
    if (hasDatabaseError(error, "42P01")) return null;
    throw error;
  }
}

export async function saveChampionPhoto(teamId: string, id: string, image: Buffer) {
  const sql = db();
  const save = () => sql`
    INSERT INTO champion_photos (team_id, photo_id, image) VALUES (${teamId}, ${id}, ${image})
    ON CONFLICT (team_id) DO UPDATE SET photo_id = EXCLUDED.photo_id, image = EXCLUDED.image
  `;
  try {
    await save();
  } catch (error) {
    if (!hasDatabaseError(error, "42P01")) throw error;
    // Older installations may receive two first uploads at the same time.
    await sql.begin(async tx => {
      await tx`SELECT pg_advisory_xact_lock(hashtext('copa_ntp.champion_photos'))`;
      await tx`CREATE TABLE IF NOT EXISTS champion_photos (
        team_id TEXT PRIMARY KEY REFERENCES teams(id) ON DELETE CASCADE,
        photo_id UUID NOT NULL UNIQUE,
        image BYTEA NOT NULL
      )`;
    });
    await save();
  }
}
