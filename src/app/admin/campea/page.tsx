import Link from "next/link";
import { redirect } from "next/navigation";
import { verifyAdmin } from "@/lib/auth";
import { getTournamentView } from "@/lib/data";
import { getHomeStage } from "@/lib/home-stage";
import { championPhotoUrl, hasDatabaseError } from "@/lib/champion-photo";
import { ChampionPhotoEditor } from "@/components/champion-photo-editor";

export default async function ChampionPage() {
  if (!(await verifyAdmin())) redirect("/admin/login");
  const data = await getTournamentView();
  const champion = getHomeStage(data).champion;
  let url: string | null = null;
  let problem = "";
  if (data.usingDemoData) {
    problem = "Não foi possível carregar o campeonato do banco. Confira a DATABASE_URL do ambiente de produção da Vercel e a conexão com o PostgreSQL.";
  } else if (champion) {
    try {
      url = await championPhotoUrl(champion.id);
    } catch (error) {
      problem = hasDatabaseError(error, "42501")
        ? "O usuário do banco precisa de permissão de leitura na tabela champion_photos."
        : "Falha ao consultar a foto no banco de dados. Tente novamente em instantes.";
    }
  }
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
      {problem ? (
        <p role="alert">{problem}</p>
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
