import { loadEnvConfig } from "@next/env";
import { setupDatabase } from "../src/lib/setup-database";

loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production");

if (!process.env.DATABASE_URL) {
  console.error("Defina DATABASE_URL no .env.local ou no ambiente antes de executar npm run db:setup.");
  process.exit(1);
}

try {
  const url = new URL(process.env.DATABASE_URL);
  if (!["postgres:", "postgresql:"].includes(url.protocol) || !url.hostname) throw new Error();
  if (url.hostname === "host.neon.tech" && url.username === "usuario") {
    console.error("DATABASE_URL contém o exemplo do projeto. Substitua-o pela conexão real do seu banco.");
    process.exit(1);
  }
} catch {
  console.error("DATABASE_URL inválida. Copie a URL de conexão PostgreSQL completa para o .env.local.");
  process.exit(1);
}

setupDatabase()
  .then((result) => {
    console.log(`Banco configurado: ${result.teams} equipes, ${result.players} atletas e ${result.matches} jogos.`);
    process.exit(0);
  })
  .catch((error) => {
    console.error("Falha ao configurar o banco:", error);
    process.exit(1);
  });
