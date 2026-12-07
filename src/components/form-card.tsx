import Link from "next/link";
import { type CopaForm, displayTime } from "@/lib/forms";

export function FormFacts({ form: f }: { form: CopaForm }) {
  return (
    <div className="form-facts">
      <strong>{f.status}</strong>
      <span>
        {displayTime(f.opens)} até {displayTime(f.closes)} (Brasília)
      </span>
      {f.capacity !== null && (
        <span>
          {Math.max(0, f.capacity - f.occupied)} de {f.capacity}{" "}
          {f.kind === "registration"
            ? "vagas disponíveis"
            : "respostas disponíveis"}
        </span>
      )}
    </div>
  );
}
export function FormCard({
  form: f,
  admin = false,
}: {
  form: CopaForm;
  admin?: boolean;
}) {
  return (
    <article className="admin-panel forms-stack">
      <span className="eyebrow">
        {f.kind === "registration" ? "Inscrição" : "Pesquisa"}
      </span>
      <h2>{f.title}</h2>
      <FormFacts form={f} />
      <Link
        className="text-link"
        href={`${admin ? "/admin" : ""}/formularios/${f.id}`}
      >
        {admin
          ? `Gerenciar · ${f.total} resposta(s)`
          : f.status === "Aberto"
            ? "Participar →"
            : "Ver detalhes →"}
      </Link>
    </article>
  );
}
