/**
 * Public “Nossa história” screen: the origin of the game in the words the team
 * can evidence.
 *
 * Keep this copy free of prizes, partnerships, solved problems and tourism
 * results that never happened: the screen and its test both read from here, and
 * the project only confirms what is written below.
 */
export const STORY_SCREEN = 'historia' as const

export const STORY = Object.freeze({
  eyebrow: 'Nossa história',
  title: 'A ideia nasceu numa procura de projeto para a FETIN.',
  standfirst: 'Quem propôs o jogo, o que motivou a equipe e como o protótipo virou aplicação web.',
  paragraphs: [
    'Maria Clara propôs o jogo quando a equipe procurava o que apresentar no festival de tecnologia e inovação do Inatel. A motivação veio de uma campanha de projetos turísticos para a cidade: a ideia era fazer um turismo que beneficiasse Santa Rita do Sapucaí e olhasse também para os seus problemas.',
    'O primeiro protótipo foi feito no Construct 3. Ele foi arquivado e o jogo virou aplicação web: a mesma ideia, agora com fotografia real, progresso guardado no próprio navegador e uma partida offline que o aplicativo prepara antes de jogar.',
  ],
  projectTitle: 'O que o projeto é hoje',
  projectItems: [
    'Quatro modos: Clássico, Desafio, Competição e Personalizado.',
    '50 cidades do Sul de Minas e 100 fotografias de fontes públicas, com autoria e licença registradas.',
    'Coleção com Caderno por cidade, Fetimons da FETIN, Segredos e Conquistas.',
    'Partida offline com preparo: o pacote da partida é baixado antes de jogar sem internet. O progresso sai numa cópia .json.',
  ],
  creditsLabel: 'Quem construiu e as fontes',
} as const)
