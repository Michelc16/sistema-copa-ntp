"use client";

import dynamic from "next/dynamic";

const FormEditor = dynamic(
  () => import("@/components/form-editor").then((m) => m.FormEditor),
  {
    ssr: false,
    loading: () => <p>Carregando editor…</p>,
  },
);

export default function Page() {
  return (
    <>
      <h1>Criar formulário</h1>
      <FormEditor />
    </>
  );
}
