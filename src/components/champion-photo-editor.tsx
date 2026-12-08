"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Trophy } from "lucide-react";

export function ChampionPhotoEditor({
  team,
  initialUrl,
}: {
  team: { id: string; name: string };
  initialUrl: string | null;
}) {
  const [url, setUrl] = useState(initialUrl);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const picker = useRef<HTMLInputElement>(null);

  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );

  function clearSelection() {
    setFile(null);
    setPreview("");
    if (picker.current) picker.current.value = "";
  }

  async function save(remove = false) {
    if (remove && !window.confirm("Remover a foto da página inicial?")) return;
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(
        `/api/admin/champion-photo?team=${encodeURIComponent(team.id)}`,
        {
          method: remove ? "DELETE" : "POST",
          body: remove ? undefined : file,
        },
      );
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.error || "Falha ao atualizar a foto.");
      setUrl(result.url);
      clearSelection();
      setMessage(
        remove ? "Foto removida." : "Foto publicada na página inicial.",
      );
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Não foi possível atualizar a foto.",
      );
    } finally {
      setBusy(false);
    }
  }
  const source = preview || url;
  return (
    <section className="admin-panel forms-stack">
      <div className="admin-panel-head">
        <div>
          <span className="eyebrow">Equipe campeã</span>
          <h2>{team.name}</h2>
        </div>
        <Trophy aria-hidden="true" color="var(--orange)" />
      </div>
      {source && (
        <div className="champion-photo-frame">
          <Image
            src={source}
            alt={`Foto da equipe ${team.name}`}
            fill
            unoptimized
          />
        </div>
      )}
      <label className="form-field">
        Foto da equipe
        <input
          ref={picker}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={busy}
          aria-describedby="photo-help"
          onChange={(event) => {
            const selected = event.target.files?.[0];
            setMessage("");
            if (!selected) {
              clearSelection();
              return;
            }
            if (
              selected.size > 4 * 1024 * 1024 ||
              !["image/jpeg", "image/png", "image/webp"].includes(selected.type)
            ) {
              clearSelection();
              setMessage("Selecione uma foto JPG, PNG ou WebP de até 4 MB.");
              return;
            }
            setPreview(URL.createObjectURL(selected));
            setFile(selected);
          }}
        />
      </label>
      <small id="photo-help">
        JPG, PNG ou WebP de até 4 MB. A foto aparece junto à homenagem na página
        inicial.
      </small>
      <div className="forms-actions">
        <button
          className="button button-primary"
          disabled={!file || busy}
          onClick={() => save()}
        >
          Publicar foto
        </button>
        {url && (
          <button
            className="button button-ghost"
            disabled={busy}
            onClick={() => save(true)}
          >
            Remover foto publicada
          </button>
        )}
      </div>
      <span role="status">{busy ? "Atualizando foto…" : message}</span>
    </section>
  );
}
