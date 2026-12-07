import Link from "next/link";
import { verifyAdmin } from "@/lib/auth";
import { redirect } from "next/navigation";
import { listForms } from "@/lib/form-store";
import { FormCard } from "@/components/form-card";

export default async function Page() {
  if (!(await verifyAdmin())) redirect("/admin/login");
  const forms = await listForms(true).catch(() => null);
  return (
    <>
      <div className="forms-actions">
        <h1>Formulários</h1>
        <Link href="/admin/formularios/novo" className="button button-primary">
          Criar formulário
        </Link>
      </div>
      {forms === null ? (
        <p>
          Banco de formulários indisponível. Confira a conexão e a configuração
          do banco.
        </p>
      ) : forms.length ? (
        forms.map((f) => <FormCard form={f} admin key={f.id} />)
      ) : (
        <p>Crie uma pesquisa ou comece pelo modelo de inscrição da 5ª Copa.</p>
      )}
    </>
  );
}
