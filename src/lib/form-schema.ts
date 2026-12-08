import { readFile } from "node:fs/promises";
import path from "node:path";
import type { TransactionSql } from "postgres";

export async function ensureFormTables(tx: TransactionSql) {
  const [state] = await tx`
    SELECT to_regclass('copa_forms') IS NOT NULL
       AND to_regclass('copa_responses') IS NOT NULL AS ready
  `;
  if (state.ready) return;

  await tx`SELECT pg_advisory_xact_lock(hashtext('copa_ntp.forms_schema'))`;
  const schema = await readFile(
    path.join(process.cwd(), "database", "forms.sql"),
    "utf8",
  );
  await tx.unsafe(schema);
}
