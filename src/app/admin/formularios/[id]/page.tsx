import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { verifyAdmin } from "@/lib/auth";
import { listForms, listEntries } from "@/lib/form-store";
import { FormEditor } from "@/components/form-editor";
import { FormReview } from "@/components/form-review";
import { FormFacts } from "@/components/form-card";

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ editar?: string }>;
}) {
  if (!(await verifyAdmin())) redirect("/admin/login");
  const { id } = await params;
  const [form] = await listForms(true, id);
  if (!form) notFound();
  const editing = (await searchParams).editar === "1";
  return (
    <>
      <Link className="text-link" href="/admin/formularios">
        ← Todos os formulários
      </Link>
      <h1>{form.title}</h1>
      {editing ? (
        <FormEditor initial={form} />
      ) : (
        <>
          <FormFacts form={form} />
          <div className="forms-actions">
            <Link className="button button-ghost" href={`?editar=1`}>
              Editar formulário
            </Link>
            {form.published && (
              <Link className="text-link" href={`/formularios/${id}`}>
                Ver no site →
              </Link>
            )}
          </div>
          <FormReview form={form} entries={await listEntries(id)} />
        </>
      )}
    </>
  );
}
