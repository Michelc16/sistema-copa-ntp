"use client";

import { useState, type FormEvent } from "react";
import { ratings, type CopaForm } from "@/lib/forms";
import { submitAnswers } from "@/app/formularios/actions";

export function FormParticipation({ form }: { form: CopaForm }) {
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const answers = Object.fromEntries(
      form.questions.map((q) => [
        q.id,
        q.type === "multiple"
          ? data.getAll(q.id).map(String)
          : String(data.get(q.id) ?? ""),
      ]),
    );
    const key = receipt || crypto.randomUUID();
    setReceipt(key);
    setBusy(true);
    setError("");
    try {
      const result = await submitAnswers(form.id, form.revision, key, answers);
      if (result.error) setError(result.error);
      else {
        setSent(true);
        window.scrollTo({ top: 0 });
      }
    } catch {
      setError("Falha de conexão. Tente enviar novamente.");
    } finally {
      setBusy(false);
    }
  }
  if (sent)
    return (
      <section role="status" className="admin-panel">
        <h2>
          {form.kind === "registration"
            ? "Inscrição recebida"
            : "Resposta recebida"}
        </h2>
        <p>
          Protocolo de envio <strong>{receipt}</strong>
        </p>
      </section>
    );
  return (
    <form onSubmit={submit} className="forms-stack">
      {form.questions.map((q, i) => (
        <fieldset className="admin-panel forms-stack" key={q.id}>
          <legend>
            {i + 1}. {q.label} {q.required ? "*" : "(opcional)"}
          </legend>
          {q.image && (
            <a href={q.image} target="_blank" rel="noreferrer">
              {/* The administrator can supply an external HTTPS image. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className="question-image"
                src={q.image}
                alt={
                  q.id === "escudos"
                    ? "Oito propostas de escudos para as equipes da Copa NTP"
                    : q.label
                }
              />
            </a>
          )}
          {q.type === "multiple" && (
            <small>Você pode marcar várias alternativas.</small>
          )}
          {q.type === "text" ? (
            <label className="form-field">
              <textarea
                aria-label={q.label}
                required={q.required}
                name={q.id}
                maxLength={2000}
              />
            </label>
          ) : (
            <div
              className={
                q.type === "rating" ? "rating-options" : "choice-options"
              }
            >
              {(q.type === "rating" ? ratings : q.options).map((option) => (
                <label key={option}>
                  <input
                    type={q.type === "multiple" ? "checkbox" : "radio"}
                    name={q.id}
                    value={option}
                    required={q.type !== "multiple" && q.required}
                  />{" "}
                  {option}
                </label>
              ))}
            </div>
          )}
        </fieldset>
      ))}
      {error && <p role="alert">{error}</p>}
      <button className="button button-primary" disabled={busy}>
        {busy
          ? "Enviando…"
          : form.kind === "registration"
            ? "Enviar inscrição"
            : "Enviar respostas"}
      </button>
    </form>
  );
}
