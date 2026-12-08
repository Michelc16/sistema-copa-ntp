"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  displayTime,
  displayAnswer,
  reviewLabels,
  type CopaForm,
  type Entry,
} from "@/lib/forms";
import { reviewEntry } from "@/app/formularios/actions";

export function FormReview({
  form,
  entries,
}: {
  form: CopaForm;
  entries: Entry[];
}) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  function exportAnswers() {
    const registration = form.kind === "registration";
    const headers = [
      "Ordem",
      "Envio (Brasília)",
      ...(registration ? ["Situação"] : []),
      ...form.questions.map((q) => q.label),
    ];
    const rows = entries.map((row, i) => [
      String(i + 1),
      displayTime(row.submitted),
      ...(registration ? [reviewLabels[row.review]] : []),
      ...form.questions.map((q) => displayAnswer(row.answers[q.id])),
    ]);
    const csv = [headers, ...rows]
      .map((row) =>
        row
          .map((value) => {
            const safe = /^[\s]*[=+@-]|^[\t\r\n]/.test(value)
              ? "'" + value
              : value;
            return '"' + safe.replaceAll('"', '""') + '"';
          })
          .join(";"),
      )
      .join("\r\n");
    const url = URL.createObjectURL(
      new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `respostas-${form.id}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  async function review(id: string, status: string) {
    if (
      status === "excluded" &&
      !confirm("Desclassificar esta inscrição e liberar a vaga?")
    )
      return;
    setBusy(true);
    setError("");
    try {
      const result = await reviewEntry(form.id, id, status);
      if (result.error) setError(result.error);
      else router.refresh();
    } catch {
      setError("Falha de conexão. Tente novamente.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="forms-stack">
      <div className="forms-actions">
        <h2>Respostas por ordem de envio ({entries.length})</h2>
        {entries.length > 0 && (
          <button className="button button-ghost" onClick={exportAnswers}>
            Exportar CSV
          </button>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
      {!entries.length && <p>Ainda não há respostas.</p>}
      {entries.map((row, i) => (
        <details className="admin-panel" key={row.id}>
          <summary>
            <strong>
              #{i + 1} ·{" "}
              {displayAnswer(row.answers[form.questions[0].id]).slice(0, 80) ||
                "Resposta"}
            </strong>{" "}
            · {displayTime(row.submitted)}
            {form.kind === "registration" && <> · {reviewLabels[row.review]}</>}
          </summary>
          <p>
            Protocolo de envio <strong>{row.receipt}</strong>
          </p>
          <dl className="answers-list">
            {form.questions.map((q) => (
              <div key={q.id}>
                <dt>{q.label}</dt>
                <dd>{displayAnswer(row.answers[q.id]) || "Sem resposta"}</dd>
              </div>
            ))}
          </dl>
          {form.kind === "registration" && (
            <label className="form-field">
              Situação da inscrição
              <select
                value={row.review}
                disabled={busy}
                onChange={(e) => review(row.id, e.target.value)}
              >
                {Object.entries(reviewLabels).map(([key, label]) => (
                  <option value={key} key={key}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          )}
        </details>
      ))}
    </section>
  );
}
