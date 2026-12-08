import Link from "next/link";
import { redirect } from "next/navigation";
import { verifyAdmin } from "@/lib/auth";
import { getTournamentView } from "@/lib/data";
import { getHomeStage } from "@/lib/home-stage";
import { championPhotoUrl } from "@/lib/champion-photo";
import { ChampionPhotoEditor } from "@/components/champion-photo-editor";

export default async function ChampionPage() {
  if (!(await verifyAdmin())) redirect("/admin/login");
  const data = await getTournamentView();
  const champion = getHomeStage(data).champion;
  const url = champion
    ? await championPhotoUrl(champion.id).catch(() => undefined)
    : null;
  return (
    <main className="forms-page forms-stack">
      <Link className="text-link" href="/admin">
        ← Painel do campeonato
      </Link>
      <div>
        <span className="eyebrow">
          {data.tournament.edition} · {data.tournament.name}
        </span>
        <h1>Foto da equipe campeã</h1>
      </div>
      {data.usingDemoData || url === undefined ? (
        <p>
          O acervo de fotos está indisponível. Confira a conexão e a
          configuração do banco de dados.
        </p>
      ) : champion ? (
        <ChampionPhotoEditor
          team={{ id: champion.id, name: champion.name }}
          initialUrl={url}
        />
      ) : (
        <p>
          O envio da foto ficará disponível quando os resultados confirmarem a
          equipe campeã.
        </p>
      )}
      <Link className="text-link" href="/">
        Ver página inicial →
      </Link>
    </main>
  );
}
