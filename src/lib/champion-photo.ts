import { db } from "./db";

export async function championPhotoUrl(teamId: string) {
  const [photo] = await db()<{ photo_id: string }[]>`
    SELECT photo_id FROM champion_photos WHERE team_id = ${teamId}
  `;
  return photo ? `/api/champion-photo/${photo.photo_id}` : null;
}
