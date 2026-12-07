import assert from "node:assert/strict";
import test from "node:test";
import { definitionSchema, validateAnswers } from "../src/lib/forms";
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
