import { db } from "@/lib/db";
import { z } from "zod";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success)
    return new Response(null, { status: 404 });
  const [photo] = await db()<{ image: Buffer }[]>`
    SELECT image FROM champion_photos WHERE photo_id = ${id}
  `;
  if (!photo) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(photo.image), {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "public, max-age=300",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
