import { db } from "./db";
import type { CopaForm, Entry } from "./forms";

export async function listForms(admin = false, id?: string) {
  const sql = db();
  return sql<CopaForm[]>`
    SELECT f.id, title, description, kind, questions, capacity, published, revision,
      to_char(opens_at AT TIME ZONE 'America/Sao_Paulo','YYYY-MM-DD"T"HH24:MI') AS opens,
      to_char(closes_at AT TIME ZONE 'America/Sao_Paulo','YYYY-MM-DD"T"HH24:MI') AS closes,
      counts.*, CASE WHEN NOT published THEN 'Rascunho' WHEN now() < opens_at THEN 'Agendado'
        WHEN now() >= closes_at THEN 'Encerrado' WHEN occupied >= capacity THEN 'Lotado'
        ELSE 'Aberto' END AS status
    FROM copa_forms f CROSS JOIN LATERAL (
      SELECT count(*)::int AS total, (count(*) FILTER (WHERE review <> 'excluded'))::int AS occupied
      FROM copa_responses WHERE form_id=f.id
    ) counts WHERE (${admin} OR published) ${id ? sql`AND f.id::text=${id}` : sql``}
    ORDER BY opens_at DESC`;
}
export async function listEntries(id: string) {
  return db()<Entry[]>`SELECT id::text, receipt, answers, review,
    to_char(submitted_at AT TIME ZONE 'America/Sao_Paulo','YYYY-MM-DD"T"HH24:MI:SS') AS submitted
    FROM copa_responses WHERE form_id=${id} ORDER BY copa_responses.id`;
}
