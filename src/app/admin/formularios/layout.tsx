import Link from "next/link";
import { redirect } from "next/navigation";
import { verifyAdmin } from "@/lib/auth";
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!(await verifyAdmin())) redirect("/admin/login");
  return (
    <main className="forms-page forms-stack">
      <Link className="text-link" href="/admin">
        ← Painel do campeonato
      </Link>
      {children}
    </main>
  );
}
