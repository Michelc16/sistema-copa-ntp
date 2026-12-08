"use client";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { blankForm, cupTemplate } from "@/lib/form-template";
import {
  type Definition,
  type CopaForm,
  type Question,
  usesOptions,
} from "@/lib/forms";
import { saveForm } from "@/app/formularios/actions";

const draftKey = "ntp:new-form:v1";

function newDraft() {
  try {
    const raw = sessionStorage.getItem(draftKey);
    if (raw) {
      const draft = JSON.parse(raw);
      if (
        typeof draft.id === "string" &&
        Array.isArray(draft.form?.questions) &&
        draft.form.questions.every(
          (q: Question) => q && Array.isArray(q.options),
        )
      )
        return { id: draft.id as string, form: draft.form as Definition };
    }
  } catch {
    /* Storage can be unavailable in private browsing. */
  }
  return { id: crypto.randomUUID(), form: blankForm };
}

export function FormEditor({ initial }: { initial?: CopaForm }) {
  const [draft] = useState(() =>
    initial ? { id: initial.id, form: initial } : newDraft(),
  );
  const [form, setForm] = useState<Definition>(draft.form);
  useEffect(() => {
    if (initial) return;
    try {
      if (form === blankForm) {
        sessionStorage.removeItem(draftKey);
        return;
      }
      sessionStorage.setItem(draftKey, JSON.stringify({ id: draft.id, form }));
    } catch {
      /* Saving to the server still works without browser storage. */
    }
  }, [draft.id, form, initial]);
  const [error, setError] = useState("");
  const [invalidField, setInvalidField] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const locked = Boolean(initial?.total);
  function change(patch: Partial<Definition>) {
    setForm((f) => ({ ...f, ...patch }));
  }
  function editQuestion(id: string, patch: Partial<Question>) {
    setForm((f) => ({
      ...f,
      questions: f.questions.map((q) => (q.id === id ? { ...q, ...patch } : q)),
    }));
  }
  async function save(event: FormEvent) {
    event.preventDefault();
    setInvalidField("");
    setBusy(true);
    setError("");
    try {
      const result = await saveForm(
        initial?.id ?? null,
        initial?.revision ?? 0,
        form,
        initial ? undefined : draft.id,
      );
      if (result.error) {
        setError(result.error);
        const field = "field" in result ? result.field : "";
        setInvalidField(field);
        document.getElementById(field)?.focus();
      } else {
        if (!initial) {
          try {
            sessionStorage.removeItem(draftKey);
          } catch {
            /* Storage unavailable. */
          }
        }
        router.push("/admin/formularios");
        router.refresh();
      }
    } catch {
      setError("Falha de conexão. Tente novamente.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={save} className="forms-stack">
      {!initial && (
        <label className="form-field">
          Ponto de partida
          <select
            defaultValue=""
            onChange={(e) => {
              if (confirm("Usar este modelo e substituir os campos em edição?"))
                setForm(e.target.value === "copa" ? cupTemplate : blankForm);
              e.target.value = "";
            }}
          >
            <option value="" disabled>
              Escolher modelo
            </option>
            <option value="copa">5º Torneio NTP · 56 vagas</option>
            <option value="blank">Formulário em branco</option>
          </select>
        </label>
      )}
      <section className="admin-panel forms-stack">
        <h2>Configuração</h2>
        {invalidField && !invalidField.startsWith("question-") && (
          <p role="alert">{error}</p>
        )}
        <label className="form-field">
          Título
          <input
            required
            maxLength={150}
            id={"title"}
            aria-invalid={invalidField === "title"}
            value={form.title}
            onChange={(e) => change({ title: e.target.value })}
          />
        </label>
        <label className="form-field">
          Orientações aos atletas
          <textarea
            maxLength={3000}
            id={"description"}
            aria-invalid={invalidField === "description"}
            value={form.description}
            onChange={(e) => change({ description: e.target.value })}
          />
        </label>
        <div className="form-grid">
          <label className="form-field">
            Modalidade
            <select
              disabled={locked}
              value={form.kind}
              onChange={(e) =>
                change({ kind: e.target.value as Definition["kind"] })
              }
            >
              <option value="survey">Pesquisa</option>
              <option value="registration">Inscrição</option>
            </select>
          </label>
          <label className="form-field">
            Limite de respostas ou vagas
            <input
              type="number"
              min="1"
              max="100000"
              placeholder="Sem limite"
              id={"capacity"}
              aria-invalid={invalidField === "capacity"}
              value={form.capacity ?? ""}
              onChange={(e) =>
                change({
                  capacity: e.target.value ? Number(e.target.value) : null,
                })
              }
            />
          </label>
          <label className="form-field">
            Abertura (Brasília)
            <input
              required
              type="datetime-local"
              id={"opens"}
              aria-invalid={invalidField === "opens"}
              value={form.opens}
              onChange={(e) => change({ opens: e.target.value })}
            />
          </label>
          <label className="form-field">
            Encerramento (Brasília)
            <input
              required
              type="datetime-local"
              min={form.opens}
              id={"closes"}
              aria-invalid={invalidField === "closes"}
              value={form.closes}
              onChange={(e) => change({ closes: e.target.value })}
            />
          </label>
        </div>
        <label>
          <input
            type="checkbox"
            checked={form.published}
            onChange={(e) => change({ published: e.target.checked })}
          />{" "}
          Publicar no site
        </label>
      </section>
      <h2>Perguntas</h2>
      {locked && (
        <p>
          As perguntas estão bloqueadas para preservar as respostas recebidas.
        </p>
      )}
      {form.questions.map((q, i) => (
        <fieldset
          key={q.id}
          disabled={locked}
          className="admin-panel forms-stack"
        >
          <legend>Pergunta {i + 1}</legend>
          {invalidField.startsWith(`question-${i}-`) && (
            <p role="alert">{error}</p>
          )}
          <label className="form-field">
            Enunciado
            <input
              required
              maxLength={600}
              id={`question-${i}-label`}
              aria-invalid={invalidField === `question-${i}-label`}
              value={q.label}
              onChange={(e) => editQuestion(q.id, { label: e.target.value })}
            />
          </label>
          <label className="form-field">
            Tipo de resposta
            <select
              value={q.type}
              onChange={(e) =>
                editQuestion(q.id, {
                  type: e.target.value as Question["type"],
                  options: usesOptions(e.target.value)
                    ? usesOptions(q.type)
                      ? q.options
                      : ["Sim", "Não"]
                    : [],
                })
              }
            >
              <option value="text">Texto livre</option>
              <option value="choice">Escolha única</option>
              <option value="multiple">Múltipla escolha (marcar várias)</option>
              <option value="rating">Nota de 1 a 5</option>
            </select>
          </label>
          {usesOptions(q.type) && (
            <label className="form-field">
              Alternativas (uma por linha)
              <textarea
                required
                id={`question-${i}-options`}
                aria-invalid={invalidField === `question-${i}-options`}
                value={q.options.join("\n")}
                onChange={(e) =>
                  editQuestion(q.id, { options: e.target.value.split("\n") })
                }
              />
            </label>
          )}
          <label className="form-field">
            Imagem de referência (opcional)
            <input
              placeholder="https://…"
              id={`question-${i}-image`}
              aria-invalid={invalidField === `question-${i}-image`}
              value={q.image}
              onChange={(e) => editQuestion(q.id, { image: e.target.value })}
            />
          </label>
          <div className="forms-actions">
            <label>
              <input
                type="checkbox"
                checked={q.required}
                onChange={(e) =>
                  editQuestion(q.id, { required: e.target.checked })
                }
              />{" "}
              Obrigatória
            </label>
            <button
              type="button"
              className="button button-ghost button-small"
              disabled={form.questions.length === 1}
              onClick={() =>
                change({
                  questions: form.questions.filter((item) => item.id !== q.id),
                })
              }
            >
              Remover pergunta
            </button>
          </div>
        </fieldset>
      ))}
      {!locked && (
        <button
          type="button"
          className="button button-ghost"
          disabled={form.questions.length >= 80}
          onClick={() =>
            change({
              questions: [
                ...form.questions,
                { ...blankForm.questions[0], id: crypto.randomUUID() },
              ],
            })
          }
        >
          Adicionar pergunta
        </button>
      )}
      {error && <p role="alert">{error}</p>}
      <button disabled={busy} className="button button-primary">
        {busy ? "Salvando…" : "Salvar formulário"}
      </button>
    </form>
  );
}
