import assert from "node:assert/strict";
import test from "node:test";
import {
  definitionSchema,
  definitionIssue,
  displayAnswer,
  validateAnswers,
} from "../src/lib/forms";
import { cupTemplate } from "../src/lib/form-template";

const scheduled = {
  ...cupTemplate,
  opens: "2027-03-01T08:00",
  closes: "2027-04-30T20:00",
};
test("modelo de inscrição aceita período válido e limita as vagas a 56", () => {
  assert.equal(definitionSchema.parse(scheduled).capacity, 56);
  assert.equal(
    scheduled.questions.filter((q) => q.type === "rating").length,
    5,
  );
  for (const closes of [
    scheduled.opens,
    "2027-02-30T20:00",
    "2027-02-28T20:00",
  ])
    assert.equal(
      definitionSchema.safeParse({ ...scheduled, closes }).success,
      false,
    );
});
test("valida obrigatoriedade, alternativas e notas no servidor", () => {
  const questions = scheduled.questions.filter((q) =>
    ["nome", "genero", "bloqueio", "patrocinio"].includes(q.id),
  );
  const answers = { nome: " Ana ", genero: "Mulher", bloqueio: "4" };
  const result = validateAnswers(questions, answers);
  assert.equal(result.nome, "Ana");
  assert.equal(result.patrocinio, "");
  for (const patch of [
    { nome: " " },
    { genero: "desconhecido" },
    { bloqueio: "6" },
  ])
    assert.throws(() => validateAnswers(questions, { ...answers, ...patch }));
});

test("ignora linhas vazias nas alternativas e identifica a pergunta com erro", () => {
  const multiple = {
    ...scheduled.questions[0],
    type: "multiple" as const,
    options: [" Quadra ", "", " Horários", " "],
  };
  const questions = [
    ...Array.from({ length: 33 }, (_, i) => ({
      ...scheduled.questions[0],
      id: `q-${i}`,
    })),
    multiple,
  ];
  const parsed = definitionSchema.parse({ ...scheduled, questions });
  assert.deepEqual(parsed.questions[33].options, ["Quadra", "Horários"]);
  const result = definitionSchema.safeParse({
    ...scheduled,
    questions: [
      ...questions.slice(0, 33),
      { ...multiple, options: ["Quadra", " Quadra "] },
    ],
  });
  assert.ok(!result.success);
  const issue = definitionIssue(result.error.issues[0]);
  assert.equal(issue.field, "question-33-options");
  assert.match(issue.error, /Pergunta 34.*Quadra/);
});

test("aceita várias opções válidas e conserva a ordem das alternativas na revisão e no CSV", () => {
  const q = {
    ...scheduled.questions[0],
    type: "multiple" as const,
    options: ["A", "B", "C"],
  };
  const result = validateAnswers([q], { [q.id]: ["C", "A"] });
  assert.deepEqual(result[q.id], ["A", "C"]);
  assert.equal(displayAnswer(result[q.id]), "A; C");
  for (const value of ["A", [], ["A", "A"], ["D"]])
    assert.throws(() => validateAnswers([q], { [q.id]: value }));
  assert.deepEqual(validateAnswers([{ ...q, required: false }], {})[q.id], []);
  assert.throws(() =>
    validateAnswers([scheduled.questions[0]], { [q.id]: ["A"] }),
  );
});
