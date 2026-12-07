import { PageHero } from "@/components/page-hero";
import { FormCard } from "@/components/form-card";
import { listForms } from "@/lib/form-store";
export default async function Page() {
  const forms = await listForms().catch(() => null);
  return (
    <>
      <PageHero
        eyebrow="Participação dos atletas"
        title="Inscrições e pesquisas"
        description="Consulte os prazos, inscreva-se na Copa e compartilhe suas sugestões com a organização."
      />
      <div className="forms-page forms-stack">
        {forms === null ? (
          <p>
            Os formulários estão temporariamente indisponíveis. Tente novamente
            em instantes.
          </p>
        ) : forms.length ? (
          forms.map((f) => <FormCard form={f} key={f.id} />)
        ) : (
          <p>Nenhum formulário publicado no momento.</p>
        )}
      </div>
    </>
  );
}
