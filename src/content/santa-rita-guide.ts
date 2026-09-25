/**
 * Editorial content for the public visit guide of Santa Rita do Sapucaí.
 *
 * Rules for this file (see AGENTS.md):
 * - every experience needs a source that is official or primary;
 * - never publish opening hours, calendars or commercial venues without a
 *   current confirmation; point the visitor to the official channel instead;
 * - the selection is an initial curation, not a personal recommendation.
 */
export type CityGuideSource = Readonly<{
  id: string
  /** Who publishes the page. */
  publisher: string
  /** Page title inside that publisher. */
  page: string
  url: string
  kind: 'oficial' | 'primária'
}>

export type CityGuideExperience = Readonly<{
  id: string
  /** Short name shown on the card and in the index. */
  title: string
  /** Concrete place, as the source names it. */
  place: string
  /** What the visit actually is. */
  proposal: string
  /** Practical ways to make the visit work. */
  combine: readonly string[]
  /** What the visitor must confirm before leaving home. */
  confirm: string
  sources: readonly CityGuideSource[]
}>

export type CityGuide = Readonly<{
  cityId: string
  cityName: string
  title: string
  standfirst: string
  accessNote: string
  /** Initial curation date; the editorial review is still pending. */
  curatedAt: string
  experiences: readonly CityGuideExperience[]
  review: Readonly<{
    title: string
    text: string
  }>
}>

const PREFEITURA: CityGuideSource = {
  id: 'pmsrs-vale-da-eletronica',
  publisher: 'Prefeitura Municipal de Santa Rita do Sapucaí',
  page: 'Santa Rita do Sapucaí — o Vale da Eletrônica',
  url: 'https://pmsrs.mg.gov.br/o-vale-da-eletronica/',
  kind: 'oficial',
}

const PREFEITURA_UNIDADES: CityGuideSource = {
  id: 'pmsrs-unidades-conservacao',
  publisher: 'Prefeitura Municipal de Santa Rita do Sapucaí',
  page: 'Reserva Biológica e Parque Natural Municipal',
  url: 'https://pmsrs.mg.gov.br/reserva-biologica-e-parque-natural-municipal/',
  kind: 'oficial',
}

export const SANTA_RITA_GUIDE: CityGuide = {
  cityId: 'santa-rita-do-sapucai',
  cityName: 'Santa Rita do Sapucaí',
  title: 'O que fazer em Santa Rita do Sapucaí',
  standfirst:
    'Cinco pontos de partida para quem chega à cidade: praça e santuário, memória da cidade, memória da eletrônica, a serra e o mirante.',
  accessNote:
    'Confirme acesso, horários e condições nos canais oficiais antes de sair. Museus, paróquia e áreas de conservação mudam o atendimento sem aviso.',
  curatedAt: '2026-09-24',
  experiences: [
    {
      id: 'praca-e-santuario',
      title: 'Praça Santa Rita e Santuário de Santa Rita de Cássia',
      place: 'Praça Santa Rita, na entrada da cidade',
      proposal:
        'A praça recebe quem chega e tem o Santuário de Santa Rita de Cássia em uma das extremidades. A festa da padroeira, em 22 de maio, é a data magna do município segundo a Prefeitura. O passeio é caminhar pela praça, entrar no santuário e entender por que a cidade carrega o nome da santa.',
      combine: [
        'Vá fora do horário de missa se quiser circular pela praça com calma.',
        'Pergunte no santuário pela agenda de missas e novenas — a programação é publicada pela própria paróquia.',
        'Deixe a praça para o fim do dia: é onde a cidade se encontra.',
      ],
      confirm: 'Agenda de celebrações e visitação ao santuário, no site oficial da paróquia.',
      sources: [
        {
          id: 'santuario-agenda',
          publisher: 'Santuário de Santa Rita de Cássia',
          page: 'Agenda e horários de missa',
          url: 'https://www.santuariocassia.com.br/agenda',
          kind: 'oficial',
        },
        PREFEITURA,
      ],
    },
    {
      id: 'museu-delfim-moreira',
      title: 'Museu Histórico Dr. Delfim Moreira',
      place: 'Praça Dr. Delfim Moreira, 42 — Família Andrade',
      proposal:
        'O museu ocupa a casa onde viveu e morreu o presidente Delfim Moreira e conta a trajetória da cidade. Foi criado em 1982 pela Lei Municipal nº 1.143/82 e é tombado como patrimônio histórico pelo Decreto nº 5.457/2006. A Prefeitura o descreve a cinco minutos de caminhada do centro comercial e a pouco mais de 50 metros da BR-459.',
      combine: [
        'Peça contexto ao responsável: o acervo é da cidade, não só do presidente.',
        'Pergunte pelas ações anuais feitas com o Ibram, como a Semana dos Museus e a Primavera dos Museus.',
        'Combine com a praça Santa Rita, que fica no caminho de entrada.',
      ],
      confirm: 'Visitação e agendamento pelo telefone e e-mail publicados na página do museu.',
      sources: [
        {
          id: 'pmsrs-museu',
          publisher: 'Prefeitura Municipal de Santa Rita do Sapucaí',
          page: 'Museu Histórico Dr. Delfim Moreira',
          url: 'https://pmsrs.mg.gov.br/museu-historico-delfim-moreira/',
          kind: 'oficial',
        },
        {
          id: 'ibram-museu',
          publisher: 'Instituto Brasileiro de Museus',
          page: 'Museu Histórico Delfim Moreira — Visite Museus',
          url: 'https://visite.museus.gov.br/instituicoes/museu-historico-delfim-moreira/',
          kind: 'oficial',
        },
      ],
    },
    {
      id: 'centro-de-memoria-inatel',
      title: 'Centro de Memória Inatel',
      place: 'Campus do Inatel — Avenida João de Camargo, 510, Centro',
      proposal:
        'O Centro de Memória Inatel (CMI) reúne acervos documentais e bibliográficos da instituição e da cidade e região, com a missão de preservar e disponibilizar essa memória. É vinculado ao Inatel e está cadastrado no Conselho Nacional de Arquivos (CONARQ), seguindo a norma brasileira de descrição arquivística.',
      combine: [
        'Diga o que você quer pesquisar: consulta em acervo documental rende mais com um tema definido.',
        'Pergunte pela memória da eletrônica e do Vale da Eletrônica, que explicam a economia da cidade.',
        'Está no centro: encaixe a visita entre a praça e o museu.',
      ],
      confirm:
        'Visita e consulta ao acervo: agende pelo telefone (35) 3471-9554 ou pelo e-mail centrodememoria@inatel.br. O espaço também é divulgado como “Espaço Memória Inatel”.',
      sources: [
        {
          id: 'inatel-centro-de-memoria',
          publisher: 'Instituto Nacional de Telecomunicações (Inatel)',
          page: 'Centro de Memória',
          url: 'https://inatel.br/centrodememoria/',
          kind: 'oficial',
        },
        {
          id: 'conarq-inatel',
          publisher: 'Conselho Nacional de Arquivos (CONARQ)',
          page: 'Entidades custodiadoras: Instituto Nacional de Telecomunicações (Inatel)',
          url: 'https://www.gov.br/conarq/pt-br/servicos-1/consulta-as-entidades-custodiadoras-de-acervos-arquivisticos-cadastradas/entidades-custodiadoras-no-estado-de-minas-gerais/instituto-nacional-de-telecomunicacoes-inatel',
          kind: 'oficial',
        },
      ],
    },
    {
      id: 'serra-do-paredao',
      title: 'Serra do Paredão e o Parque Ecológico Municipal',
      place: 'Serra do Paredão e Parque Ecológico Municipal Dr. Cyro de Luna Dias',
      proposal:
        'A serra que fecha o horizonte da cidade tem dois usos bem diferentes. No espigão fica a rampa do Clube Sul Mineiro de Voo Livre, em propriedade particular, com condições de voo livre descritas pela Prefeitura ao longo de quase 5 quilômetros de espigão. Abaixo, o Parque Ecológico Municipal Dr. Cyro de Luna Dias — criado pela Lei Municipal nº 1.098/80 e nomeado pela Lei nº 4.072/2006 — protege remanescente de Mata Atlântica e mantém viveiro de mudas. A Reserva Biológica da Serra de Santa Rita Mítzi Brandão é unidade de conservação de proteção integral e não abre à visitação pública, exceto em atividades educacionais previstas no plano de manejo.',
      combine: [
        'Voo livre: fale com o clube, que responde pela rampa e pelo acesso à propriedade particular.',
        'Trilha e viveiro: procure a Divisão de Meio Ambiente e Desenvolvimento Sustentável da Prefeitura, órgão gestor das unidades de conservação do município.',
        'Respeite o relevo e o tempo: serra, chuva de verão e estrada de terra pedem dia inteiro e previsão conferida.',
      ],
      confirm:
        'Acesso, autorização e condições — parte da área protegida não é aberta à visitação e cada unidade tem regra própria.',
      sources: [PREFEITURA, PREFEITURA_UNIDADES],
    },
    {
      id: 'santo-cruzeiro',
      title: 'Santo Cruzeiro',
      place: 'Alto de um monte, acima da cidade',
      proposal:
        'Ponto turístico indicado pela própria Prefeitura: o Santo Cruzeiro fica no alto de um monte e oferece uma visão panorâmica da cidade. É um passeio curto de mirante, bom para ver a mancha urbana, o vale e a serra.',
      combine: [
        'Leve água: mesmo curta, a subida é de morro.',
        'Vá no fim da tarde, quando a luz bate de lado na cidade.',
        'Confirme o caminho com quem é da cidade — o acesso é por rua de bairro.',
      ],
      confirm: 'Acesso e melhor horário com a Prefeitura: é ponto turístico municipal, sem portaria.',
      sources: [PREFEITURA],
    },
  ],
  review: {
    title: 'Curadoria inicial, revisão pendente',
    text:
      'Esta lista foi montada a partir de páginas oficiais e fontes primárias e ainda vai passar pela revisão editorial da equipe com quem conhece Santa Rita do Sapucaí. Não é recomendação pessoal nem publicidade: é um ponto de partida para a conversa.',
  },
}

export function cityGuideFor(cityId: string): CityGuide | null {
  return cityId === SANTA_RITA_GUIDE.cityId ? SANTA_RITA_GUIDE : null
}
