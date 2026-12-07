import type { Definition, Question } from "./forms";

function question(
  id: string,
  label: string,
  type: Question["type"] = "choice",
  options: string[] = ["Sim", "Não"],
  required = true,
): Question {
  return {
    id,
    label,
    type,
    options: type === "choice" ? options : [],
    required,
    image: "",
  };
}
export const blankForm: Definition = {
  title: "",
  description: "",
  kind: "survey",
  opens: "",
  closes: "",
  capacity: null,
  published: false,
  questions: [question("pergunta-1", "", "text")],
};
export const cupTemplate: Definition = {
  ...blankForm,
  title: "Inscrição para o 5º Torneio NTP",
  kind: "registration",
  capacity: 56,
  description:
    "As vagas serão preenchidas por ordem de inscrição. A organização vai conferir as respostas e poderá desclassificar inscrições com informações incoerentes. Avalie suas habilidades com sinceridade para ajudar na formação de equipes equilibradas.",
  questions: [
    question("nome", "Nome completo", "text"),
    question(
      "genero",
      "Qual é seu gênero? Usaremos a informação para equilibrar a composição das equipes.",
      "choice",
      ["Homem", "Mulher"],
    ),
    question(
      "calendario",
      "Você pode jogar no último fim de semana de cada mês, de agosto a novembro, e no primeiro fim de semana de dezembro?",
    ),
    question(
      "domingos",
      "Você pode jogar nos quatro últimos domingos de agosto e de setembro, das 10h30 às 16h? A previsão considera um tempo técnico de dois minutos por equipe a cada set. As equipes passarão por todos os horários.",
    ),
    question(
      "coletes",
      "Você concorda em incluir coletes com as cores das equipes no valor da inscrição?",
    ),
    {
      ...question(
        "escudos",
        "O que você acha de usar estes escudos nas camisas?",
        "choice",
        ["É interessante", "Não acho relevante"],
      ),
      image: "/escudos-5-copa.jpg",
    },
    question("arbitragem", "Devemos manter a equipe de arbitragem?"),
    question(
      "indicacao",
      "Se quiser indicar outra equipe de arbitragem, informe o nome e o contato.",
      "text",
      [],
      false,
    ),
    question(
      "juizes",
      "Concorda com a contratação de dois juízes de rede, dois juízes de linha e um apontador?",
    ),
    question(
      "alternativa",
      "Se preferir outra composição para a arbitragem, descreva sua sugestão.",
      "text",
      [],
      false,
    ),
    question("atletas", "Devemos manter sete atletas por equipe?"),
    question(
      "quantidade",
      "Se propõe mudar o tamanho da equipe, quantos atletas sugere?",
      "text",
      [],
      false,
    ),
    question(
      "periodo",
      "Concorda com o período de inscrições proposto, de 1º de março a 30 de abril de 2027?",
    ),
    question(
      "pagamento",
      "Concorda com as datas de pagamento propostas para 2027 (8 de maio, 12 de junho e 10 de julho)?",
    ),
    question(
      "patrocinio",
      "Conhece alguém que possa patrocinar a Copa? Deixe sua indicação.",
      "text",
      [],
      false,
    ),
    question(
      "trofeu",
      "Além das medalhas, concorda em incluir na inscrição um troféu reutilizado a cada Copa, trocando o adesivo da equipe vencedora?",
    ),
    question(
      "isencao",
      "Os campeões devem ganhar isenção da inscrição na próxima Copa? A proposta começa na 5ª edição.",
    ),
    question("final", "Como prefere comemorar a final?", "choice", [
      "Churrasco",
      "Comida, como feijão tropeiro",
      "Prefiro sem comemoração",
    ]),
    ...["Bloqueio", "Passe", "Saque", "Ataque", "Defesa"].map((skill) =>
      question(
        skill.toLowerCase(),
        `Como você avalia seu desempenho em ${skill.toLowerCase()}?`,
        "rating",
      ),
    ),
  ],
};
