import { z } from "zod";

const questionSchema = z
  .object({
    id: z.string().regex(/^[a-zA-Z0-9-]{1,64}$/),
    label: z.string().trim().min(1).max(600),
    type: z.enum(["text", "choice", "rating"]),
    required: z.boolean(),
    options: z.array(z.string().trim().min(1).max(200)).max(30),
    image: z.union([
      z.literal(""),
      z.literal("/escudos-5-copa.jpg"),
      z.url({ protocol: /^https$/ }).max(2000),
    ]),
  })
  .refine(
    (q) =>
      q.type !== "choice" ||
      (q.options.length >= 2 && new Set(q.options).size === q.options.length),
  );

export const definitionSchema = z
  .object({
    title: z.string().trim().min(1).max(150),
    description: z.string().trim().max(3000),
    kind: z.enum(["registration", "survey"]),
    opens: z.iso
      .datetime({ local: true, precision: -1 })
      .regex(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/),
    closes: z.iso
      .datetime({ local: true, precision: -1 })
      .regex(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/),
    capacity: z.number().int().positive().max(100000).nullable(),
    questions: z.array(questionSchema).min(1).max(80),
    published: z.boolean(),
  })
  .refine(
    (f) =>
      f.opens < f.closes &&
      new Set(f.questions.map((q) => q.id)).size === f.questions.length,
  );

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
  answers: Record<string, string>;
  submitted: string;
  review: "pending" | "approved" | "excluded";
};
export const reviewLabels = {
  pending: "Pendente",
  approved: "Aprovada",
  excluded: "Desclassificada",
};
export const ratings = ["1", "2", "3", "4", "5"];

export function validateAnswers(
  questions: Question[],
  input: Record<string, string>,
) {
  const answers: Record<string, string> = Object.create(null);
  for (const q of questions) {
    const value = (Object.hasOwn(input, q.id) ? input[q.id] : "").trim();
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
