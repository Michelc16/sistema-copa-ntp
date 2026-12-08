import { z } from "zod";

export function usesOptions(type: string) {
  return type === "choice" || type === "multiple";
}

const questionSchema = z
  .object({
    id: z.string().regex(/^[a-zA-Z0-9-]{1,64}$/),
    label: z
      .string()
      .trim()
      .min(1, "Escreva o enunciado.")
      .max(600, "Use até 600 caracteres no enunciado."),
    type: z.enum(["text", "choice", "multiple", "rating"]),
    required: z.boolean(),
    options: z
      .array(z.string().trim())
      .transform((lines) => lines.filter(Boolean))
      .pipe(
        z
          .array(z.string().max(200, "Use até 200 caracteres por alternativa."))
          .max(30, "Use até 30 alternativas."),
      ),
    image: z
      .string()
      .trim()
      .pipe(
        z.union(
          [
            z.literal(""),
            z.literal("/escudos-5-copa.jpg"),
            z.url({ protocol: /^https$/ }).max(2000),
          ],
          {
            error:
              "Informe um endereço HTTPS válido para a imagem ou deixe o campo vazio.",
          },
        ),
      ),
  })
  .superRefine((q, ctx) => {
    if (!usesOptions(q.type)) return;
    if (q.options.length < 2)
      ctx.addIssue({
        code: "custom",
        path: ["options"],
        message: "Informe pelo menos duas alternativas, uma por linha.",
      });
    const duplicate = q.options.find(
      (option, i) => q.options.indexOf(option) !== i,
    );
    if (duplicate)
      ctx.addIssue({
        code: "custom",
        path: ["options"],
        message: `A alternativa “${duplicate}” aparece mais de uma vez.`,
      });
  });

const localMinute = z.iso
  .datetime({
    local: true,
    precision: -1,
    error: "Informe uma data e um horário válidos.",
  })
  .regex(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/, "Use o horário de Brasília.");

export const definitionSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Informe o título.")
      .max(150, "Use até 150 caracteres no título."),
    description: z
      .string()
      .trim()
      .max(3000, "Use até 3.000 caracteres nas orientações."),
    kind: z.enum(["registration", "survey"]),
    opens: localMinute,
    closes: localMinute,
    capacity: z.number().int().positive().max(100000).nullable(),
    questions: z.array(questionSchema).min(1).max(80),
    published: z.boolean(),
  })
  .refine((f) => f.opens < f.closes, {
    path: ["closes"],
    message: "O encerramento deve ser posterior à abertura.",
  })
  .refine(
    (f) => new Set(f.questions.map((q) => q.id)).size === f.questions.length,
    {
      path: ["questions"],
      message: "Cada pergunta precisa ter uma identificação única.",
    },
  );

export function definitionIssue(issue: z.core.$ZodIssue) {
  const [key, index, property] = issue.path;
  if (key === "questions" && typeof index === "number") {
    return {
      field: `question-${index}-${String(property ?? "label")}`,
      error: `Pergunta ${index + 1} — ${issue.message}`,
    };
  }
  const labels: Record<string, string> = {
    opens: "Abertura",
    closes: "Encerramento",
    capacity: "Limite de vagas",
    questions: "Perguntas",
    title: "Título",
    description: "Orientações",
  };
  return {
    field: String(key),
    error: `${labels[String(key)] ?? "Formulário"} — ${key === "capacity" ? "Informe um número inteiro entre 1 e 100.000 ou deixe em branco." : issue.message}`,
  };
}

export type Definition = z.infer<typeof definitionSchema>;
export type Question = Definition["questions"][number];
export type CopaForm = Definition & {
  id: string;
  revision: number;
  total: number;
  occupied: number;
  status: string;
};
export type Entry = {
  id: string;
  receipt: string;
  answers: Answers;
  submitted: string;
  review: "pending" | "approved" | "excluded";
};
export const reviewLabels = {
  pending: "Pendente",
  approved: "Aprovada",
  excluded: "Desclassificada",
};
export const ratings = ["1", "2", "3", "4", "5"];

export type Answers = Record<string, string | string[]>;
export function displayAnswer(value: string | string[] | undefined) {
  return Array.isArray(value) ? value.join("; ") : (value ?? "");
}

export function validateAnswers(questions: Question[], input: Answers) {
  const answers: Answers = Object.create(null);
  for (const q of questions) {
    const raw = Object.hasOwn(input, q.id) ? input[q.id] : undefined;
    if (q.type === "multiple") {
      const selected = raw ?? [];
      if (
        !Array.isArray(selected) ||
        selected.some((option) => !q.options.includes(option)) ||
        new Set(selected).size !== selected.length
      )
        throw new Error(`Confira as alternativas marcadas em “${q.label}”.`);
      if (q.required && selected.length === 0)
        throw new Error(`Marque pelo menos uma alternativa em “${q.label}”.`);
      answers[q.id] = q.options.filter((option) => selected.includes(option));
      continue;
    }
    if (Array.isArray(raw))
      throw new Error(`Confira a resposta para “${q.label}”.`);
    const value = (raw ?? "").trim();
    if (!value && q.required)
      throw new Error(`Responda à pergunta “${q.label}”.`);
    if (
      value.length > 2000 ||
      (value &&
        q.type !== "text" &&
        !(q.type === "rating" ? ratings : q.options).includes(value))
    )
      throw new Error(`Confira a resposta para “${q.label}”.`);
    answers[q.id] = value;
  }
  return answers;
}

export function displayTime(value: string) {
  const [date, time] = value.split("T");
  return date.split("-").reverse().join("/") + " às " + time;
}
