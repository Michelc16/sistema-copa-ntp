import Link from "next/link";
import { notFound } from "next/navigation";
import { listForms } from "@/lib/form-store";
import { PageHero } from "@/components/page-hero";
import { FormFacts } from "@/components/form-card";
import { FormParticipation } from "@/components/form-participation";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [form] = await listForms(false, (await params).id);
  if (!form) notFound();
  return (
    <>
      <PageHero
        eyebrow={form.kind === "registration" ? "Inscrição" : "Pesquisa"}
        title={form.title}
        description={form.description}
      />
      <div className="forms-page forms-stack">
        <Link className="text-link" href="/formularios">
          ← Inscrições e pesquisas
        </Link>
        <FormFacts form={form} />
        {form.status === "Aberto" ? (
          <FormParticipation form={form} />
        ) : (
          <p>
            {form.status === "Agendado"
              ? "O envio estará disponível a partir da abertura."
              : form.status === "Lotado"
                ? "Todas as vagas foram preenchidas."
                : "O período de participação terminou."}
          </p>
        )}
      </div>
    </>
  );
}
