# 4ª Copa NTP — sistema oficial do campeonato

Sistema web completo e responsivo para organizar a 4ª Copa NTP de vôlei. A área pública não exige cadastro. Somente a conta administrativa configurada nas variáveis de ambiente pode alterar informações.

## O que está pronto

- Página inicial profissional com identidade visual NTP, comunicado, próximos jogos e resumo da classificação.
- Calendário com fase de grupos, quartas de final, semifinais, disputa de 3º lugar e final.
- Placar completo, incluindo resultado de cada set e status “ao vivo”.
- Classificação automática por grupos a partir dos resultados.
- Ajuste administrativo de pontos para punição, W.O., bônus ou correção.
- Oito equipes e 56 atletas cadastrados conforme o material fornecido.
- Página de equipes e elencos, regulamento editável e chaveamento das finais.
- Painel protegido para criar, ordenar, ocultar e excluir fases; adicionar, mover e excluir jogos; e editar campeonato, equipes, atletas, placares, regras e pontuação.
- Modo de demonstração: o site funciona com os dados iniciais mesmo antes de conectar o Neon.
- Banco PostgreSQL preparado para Neon e implantação preparada para Vercel.
- Proteção por cookie HTTP-only, JWT com validade de 8 horas, SameSite estrito, validação de origem e validação de todos os dados recebidos.

## Implantação no Vercel + Neon

### 1. Criar o banco no Neon

1. Crie um projeto em `https://console.neon.tech`.
2. Abra **Connect** e copie a connection string PostgreSQL com `sslmode=require`.
3. Guarde esse valor para a variável `DATABASE_URL`.

### 2. Publicar o projeto

1. Descompacte este projeto e envie os arquivos para um repositório no GitHub.
2. No Vercel, clique em **Add New > Project** e importe o repositório.
3. O Vercel reconhecerá automaticamente o Next.js. Não altere os comandos de build.
4. Em **Settings > Environment Variables**, adicione todas as variáveis:

```env
DATABASE_URL=postgresql://usuario:senha@host.neon.tech/neondb?sslmode=require
ADMIN_EMAIL=seu-email@dominio.com
ADMIN_PASSWORD=uma-senha-forte-com-pelo-menos-10-caracteres
JWT_SECRET=um-segredo-longo-e-aleatorio-com-mais-de-32-caracteres
SETUP_SECRET=outra-chave-longa-e-aleatoria
```

Você pode gerar segredos pelo terminal:

```bash
openssl rand -base64 48
```

Use um valor diferente para `JWT_SECRET` e `SETUP_SECRET`. Nunca envie o arquivo `.env.local` ao GitHub.

### 3. Criar as tabelas e os dados iniciais

Depois do primeiro deploy, abra:

```text
https://SEU-DOMINIO.vercel.app/configurar
```

Informe o valor definido em `SETUP_SECRET`. Essa ação cria ou atualiza a estrutura do banco e cadastra campeonato, regras, cinco fases, equipes, atletas e 20 partidas. Na primeira execução desta versão, o cronograma futuro é migrado para o modelo oficial do novo cartaz; as execuções seguintes não repetem essa migração.

### 4. Entrar no painel

Abra `/admin/login` e entre com `ADMIN_EMAIL` e `ADMIN_PASSWORD`. O público continuará acessando o site normalmente, mas não terá acesso às operações de edição.

## Desenvolvimento local

Requisitos: Node.js 20.9 ou superior e um banco Neon/PostgreSQL.

```bash
npm install
cp -n .env.example .env.local
# Preencha DATABASE_URL no .env.local com a conexão real antes de continuar.
npm run db:setup
npm run dev
```

O site abrirá em `http://localhost:3000`. Se `DATABASE_URL` não estiver preenchida, o site abrirá em modo de demonstração.

## Pontuação configurada

- Vitória por 2 sets a 0: vencedor recebe 3 pontos.
- Vitória por 2 sets a 1: vencedor recebe 2 pontos e perdedor recebe 1 ponto.
- Ordem de desempate automática: pontos, vitórias, saldo de sets e saldo de pontos.
- O confronto direto permanece indicado no regulamento e pode ser resolvido com o ajuste administrativo quando todos os critérios anteriores empatarem.

## Comandos de qualidade

```bash
npm test
npm run typecheck
npm run lint
npm run build
```

## Rotas principais

| Rota | Função |
| --- | --- |
| `/` | Página inicial |
| `/jogos` | Jogos, datas e resultados |
| `/classificacao` | Classificação e mata-mata |
| `/equipes` | Equipes e atletas |
| `/regras` | Regulamento oficial |
| `/admin/login` | Login da organização |
| `/admin` | Painel protegido |
| `/configurar` | Configuração inicial do Neon |
| `/api/health` | Diagnóstico de conexão |

## Observações antes de divulgar

- Confirme o nome exato de cada atleta no painel; os nomes iniciais foram transcritos da planilha enviada.
- O calendário distribui a fase de grupos em turno único, as quartas em 28/11 e 29/11, as semifinais em 05/12 e as decisões em 06/12.
- Revise o nome da quadra, cidade e perfil de Instagram na primeira publicação.
- Marque uma partida como **Encerrado** somente depois de preencher ao menos dois sets válidos; a classificação usa apenas partidas encerradas.

## Chaveamento automático

O formato oficial usa dois grupos de quatro equipes. Quando todos os jogos dos grupos têm resultados válidos, as vagas vazias das quartas são preenchidas automaticamente: 1º A × 4º B, 2º A × 3º B, 1º B × 4º A e 2º B × 3º A. As semifinais cruzam Q1 × Q3 e Q2 × Q4. Os vencedores seguem à final e os perdedores das semifinais disputam o terceiro lugar.

Em **Admin → Fases e jogos**, a opção **Automática** mostra a equipe calculada. Escolher uma equipe fixa aquela vaga manualmente; selecionar Automática novamente restaura o cálculo. As alterações aparecem na classificação, no calendário e na página inicial. Ao salvar um jogo com placar ou em andamento, as equipes são gravadas para que correções posteriores na classificação não atribuam o resultado a outras equipes. Se uma correção afetar um confronto já iniciado, revise suas equipes manualmente.

A atualização é compatível com o banco existente e não requer executar o setup novamente. As vagas automáticas são calculadas ao carregar os dados, inclusive para uma fase de grupos encerrada antes desta atualização. Os confrontos usam a ordem de cadastro dentro das fases oficiais (`quarterfinal`, `semifinal`, `final`, `third_place`), independentemente de remarcações de horário. Fases personalizadas e jogos excluídos devem ser cadastrados e organizados no painel.

## Página inicial durante o mata-mata

Após a conclusão válida de todos os jogos dos grupos, a home troca as tabelas por uma abertura dedicada à fase atual, com confronto em destaque, equipes, horário, local e acesso à programação. A fase destacada avança automaticamente de quartas para semifinais e decisões; final e terceiro lugar aparecem juntos. Jogos ao vivo têm prioridade no destaque. Ao concluir as decisões, a página celebra a equipe campeã.

As fases ocultas no admin não aparecem na programação da home. A classificação dos grupos continua disponível em `/classificacao`. O cartaz de agosto fica restrito à apresentação da fase de grupos. A nova apresentação usa os dados existentes e não exige alteração no banco. Prévia visual verificada com dados de teste em larguras de 1440, 390 e 320 pixels.

### Inscrições e pesquisas

Em **Painel do campeonato → Formulários**, crie um formulário em branco ou selecione o modelo do 5º Torneio NTP. Defina a abertura e o encerramento no horário de Brasília e marque **Publicar no site** para disponibilizá-lo em `/formularios`. O formulário aceita envios a partir da abertura e até o instante anterior ao encerramento.

O painel lista as respostas por ordem de envio e permite exportá-las em CSV. Inscrições pendentes e aprovadas ocupam vaga. A desclassificação libera a vaga e mantém as respostas para conferência. Após o primeiro envio, as perguntas ficam bloqueadas para preservar o histórico. Em instalações existentes, execute `npm run db:setup` com `DATABASE_URL` configurada para criar as tabelas de formulários e respostas.
