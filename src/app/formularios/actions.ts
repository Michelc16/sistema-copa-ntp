"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { ensureFormTables } from "@/lib/form-schema";
import { verifyAdmin } from "@/lib/auth";
import {
  definitionSchema,
  definitionIssue,
  type Answers,
  validateAnswers,
  type Definition,
  type Question,
} from "@/lib/forms";

class FormError extends Error {}
const message = (error: unknown) =>
  error instanceof FormError
    ? error.message
    : "Serviço indisponível. Tente novamente em instantes.";

function saveError(error: unknown) {
  if (error instanceof FormError) return error.message;
  const code =
    error instanceof Error && "code" in error ? String(error.code) : "";
  console.error("Falha ao salvar formulário", { code: code || "sem código" });
  if (error instanceof Error && error.message === "DATABASE_URL_NOT_CONFIGURED")
    return "Configure DATABASE_URL no ambiente da aplicação e tente salvar novamente.";
  if (code === "42501")
    return "O usuário do banco não tem permissão para criar ou gravar os formulários. Confira as permissões nas tabelas copa_forms e copa_responses e no esquema do PostgreSQL.";
  if (code === "28P01" || code === "28000")
    return "O banco recusou as credenciais. Confira a DATABASE_URL usada pela aplicação.";
  if (code === "42703")
    return "A estrutura das tabelas de formulários é incompatível com esta versão. Confira as colunas do banco.";
  if (code === "25006")
    return "A conexão com o banco está em modo de leitura. Configure uma conexão que permita gravação.";
  if (/^(08|ECONN|CONNECT_|ETIMEDOUT|ENOTFOUND|EAI_AGAIN|57P0)/.test(code))
    return "Falha na conexão com o banco. Confira a conexão e tente salvar novamente.";
  return "O banco não confirmou o salvamento. Consulte os logs da aplicação e tente novamente.";
}

export async function saveForm(
  id: string | null,
  revision: number,
  input: Definition,
  creationId?: string,
) {
  if (!(await verifyAdmin())) return { error: "Entre novamente no painel." };
  const parsed = definitionSchema.safeParse(input);
  if (!parsed.success) return definitionIssue(parsed.error.issues[0]);
  const f = parsed.data;
  if (creationId !== undefined && !z.uuid().safeParse(creationId).success)
    return { error: "Identificação do rascunho inválida." };
  const key = id ?? creationId ?? crypto.randomUUID();
  try {
    await db().begin(async (tx) => {
      await ensureFormTables(tx);
      const opens = tx`${f.opens}::text::timestamp AT TIME ZONE 'America/Sao_Paulo'`;
      const closes = tx`${f.closes}::text::timestamp AT TIME ZONE 'America/Sao_Paulo'`;
      if (!id) {
        const inserted =
          await tx`INSERT INTO copa_forms(id,title,description,kind,opens_at,closes_at,capacity,questions,published)
          VALUES (${key},${f.title},${f.description},${f.kind},${opens},${closes},${f.capacity},${tx.json(f.questions)},${f.published}) ON CONFLICT (id) DO NOTHING RETURNING id`;
        if (!inserted.length) {
          const [same] =
            await tx`SELECT id FROM copa_forms WHERE id=${key} AND title=${f.title} AND description=${f.description}
            AND kind=${f.kind} AND opens_at=${opens} AND closes_at=${closes} AND capacity IS NOT DISTINCT FROM ${f.capacity}
            AND questions=${tx.json(f.questions)}::jsonb AND published=${f.published}`;
          if (!same)
            throw new FormError(
              "Este rascunho já foi salvo com outro conteúdo. Abra o formulário na lista para editá-lo.",
            );
        }
        return;
      }
      const [old] =
        await tx`SELECT revision, kind, questions=${tx.json(f.questions)}::jsonb AS same FROM copa_forms WHERE id=${id} FOR UPDATE`;
      if (!old || old.revision !== revision)
        throw new FormError(
          "O formulário mudou. Recarregue a página para editar a versão atual.",
        );
      const [counts] =
        await tx`SELECT count(*)::int AS total, (count(*) FILTER (WHERE review <> 'excluded'))::int AS occupied FROM copa_responses WHERE form_id=${id}`;
      if (counts.total && (!old.same || old.kind !== f.kind))
        throw new FormError(
          "As perguntas e a modalidade ficam fixas após a primeira resposta.",
        );
      if (f.capacity !== null && counts.occupied > f.capacity)
        throw new FormError("O limite precisa comportar as vagas já ocupadas.");
      await tx`UPDATE copa_forms SET title=${f.title},description=${f.description},kind=${f.kind},opens_at=${opens},closes_at=${closes},
        capacity=${f.capacity},questions=${tx.json(f.questions)},published=${f.published},revision=revision+1 WHERE id=${id}`;
    });
    revalidatePath("/formularios");
    return { id: key };
  } catch (error) {
    return { error: saveError(error) };
  }
}

export async function submitAnswers(
  id: string,
  revision: number,
  receipt: string,
  input: Answers,
) {
  if (
    !z.uuid().safeParse(receipt).success ||
    !z
      .record(
        z.string(),
        z.union([z.string().max(2000), z.array(z.string().max(200)).max(30)]),
      )
      .safeParse(input).success
  )
    return { error: "Respostas inválidas." };
  try {
    await db().begin(async (tx) => {
      const [f] = await tx`SELECT * FROM copa_forms WHERE id=${id} FOR UPDATE`;
      if (!f) throw new FormError("Formulário indisponível.");
      if (
        (
          await tx`SELECT 1 FROM copa_responses WHERE form_id=${id} AND receipt=${receipt}`
        ).length
      )
        return;
      const [availability] =
        await tx`SELECT clock_timestamp() >= opens_at AND clock_timestamp() < closes_at AS open,
        (SELECT count(*) FROM copa_responses WHERE form_id=${id} AND review <> 'excluded') >= capacity AS full FROM copa_forms WHERE id=${id}`;
      if (!f.published || !availability.open)
        throw new FormError(
          "O formulário está fora do período de recebimento.",
        );
      if (availability.full)
        throw new FormError("Todas as vagas foram preenchidas.");
      if (f.revision !== revision)
        throw new FormError(
          "O formulário foi atualizado. Recarregue a página antes de responder.",
        );
      let answers;
      try {
        answers = validateAnswers(f.questions as Question[], input);
      } catch (error) {
        throw new FormError((error as Error).message);
      }
      await tx`INSERT INTO copa_responses(form_id,receipt,answers) VALUES (${id},${receipt},${tx.json(answers)})`;
    });
    return { ok: true };
  } catch (error) {
    return { error: message(error) };
  }
}

export async function reviewEntry(id: string, entry: string, review: string) {
  if (!(await verifyAdmin())) return { error: "Entre novamente no painel." };
  if (!["pending", "approved", "excluded"].includes(review))
    return { error: "Situação inválida." };
  try {
    await db().begin(async (tx) => {
      await tx`SELECT id FROM copa_forms WHERE id=${id} FOR UPDATE`;
      const [row] =
        await tx`SELECT review FROM copa_responses WHERE id=${entry} AND form_id=${id}`;
      if (!row) throw new FormError("Resposta indisponível.");
      if (row.review === "excluded" && review !== "excluded") {
        const [f] =
          await tx`SELECT capacity <= (SELECT count(*) FROM copa_responses WHERE form_id=${id} AND review <> 'excluded') AS full FROM copa_forms WHERE id=${id}`;
        if (f.full) throw new FormError("Todas as vagas estão ocupadas.");
      }
      await tx`UPDATE copa_responses SET review=${review} WHERE id=${entry} AND form_id=${id}`;
    });
    revalidatePath(`/admin/formularios/${id}`);
    return { ok: true };
  } catch (error) {
    return { error: message(error) };
  }
}
