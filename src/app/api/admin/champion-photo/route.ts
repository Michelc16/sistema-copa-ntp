import { NextResponse } from "next/server";
import sharp from "sharp";
import { authorizeMutation } from "@/lib/http";
import { hasDatabaseError, saveChampionPhoto } from "@/lib/champion-photo";
import { db } from "@/lib/db";
import { getTournamentView } from "@/lib/data";
import { getHomeStage } from "@/lib/home-stage";

const limit = 4 * 1024 * 1024;
const fail = (error: string, status: number) =>
  NextResponse.json({ error }, { status });

async function changePhoto(request: Request) {
  const denied = await authorizeMutation(request);
  if (denied) return denied;
  const data = await getTournamentView();
  if (data.usingDemoData)
    return fail("O banco de dados está indisponível.", 503);
  const champion = getHomeStage(data).champion;
  if (
    !champion ||
    new URL(request.url).searchParams.get("team") !== champion.id
  ) {
    return fail("O resultado do campeonato mudou. Atualize o painel.", 409);
  }

  try {
    const sql = db();
    if (request.method === "DELETE") {
      await sql`DELETE FROM champion_photos WHERE team_id = ${champion.id}`;
      return NextResponse.json({ url: null });
    }

    if (Number(request.headers.get("content-length")) > limit)
      return fail("A foto deve ter até 4 MB.", 413);
    const bytes = Buffer.from(await request.arrayBuffer());
    if (bytes.length > limit) return fail("A foto deve ter até 4 MB.", 413);

    let image: Buffer;
    try {
      const input = sharp(bytes, { limitInputPixels: 50_000_000 });
      const { format } = await input.metadata();
      if (!["jpeg", "png", "webp"].includes(format))
        return fail("Selecione uma imagem JPG, PNG ou WebP.", 415);
      image = await input
        .rotate()
        .resize({
          width: 1600,
          height: 1200,
          fit: "inside",
          withoutEnlargement: true,
        })
        .webp({ quality: 85 })
        .toBuffer();
    } catch {
      return fail(
        "Não foi possível ler a foto. Use um arquivo JPG, PNG ou WebP de até 50 megapixels.",
        422,
      );
    }
    const id = crypto.randomUUID();
    await saveChampionPhoto(champion.id, id, image);
    return NextResponse.json({ url: `/api/champion-photo/${id}` });
  } catch (error) {
    if (hasDatabaseError(error, "42501")) {
      return fail("O usuário do banco não tem permissão para configurar ou atualizar a tabela champion_photos. Execute o db:setup com o proprietário do banco e confira as permissões de gravação da aplicação.", 503);
    }
    console.error(
      "Falha ao atualizar foto da campeã",
      error instanceof Error ? error.message : "erro no banco",
    );
    return fail(
      "Não foi possível salvar a alteração. Confira a configuração do banco e tente novamente.",
      503,
    );
  }
}
export { changePhoto as POST, changePhoto as DELETE };
