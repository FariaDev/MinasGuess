/** One light “fala da estrada” per city — not part of the content pipeline. */
export const CITY_RARE_LINES: Readonly<Record<string, string>> = {
  'santa-rita-do-sapucai': 'No Vale da Eletrônica até o vento parece carregar Wi‑Fi.',
  varginha: 'Dizem que o ET veio só pelo café forte da região.',
  'pocos-de-caldas': 'Fontes quentes e cassino: o tempo aqui finge que não corre.',
  'tres-pontas': 'Três pontas, mil cafés — o cheiro chega antes do mapa.',
  itajuba: 'Engenharia no sangue e serra no peito.',
  'eloi-mendes': 'O Cristo na entrada já avisa: Sul de Minas começa aqui.',
  'pouso-alegre': 'Centro agitado com alma de praça mineira.',
  caxambu: 'Água mineral e parque: veraneio que não envelheceu.',
  itamonte: 'Na subida, o frio chega antes da placa.',
  lavras: 'Campus e calçada: conversa em tom de universidade.',
  machado: 'Ponte, rio e fé — a cidade cabe em mais de um cartão-postal.',
  'sao-thome-das-letras': 'A pedra conta a história antes do guia.',
  extrema: 'Vitrine nova, sotaque ainda mineiro.',
  goncalves: 'Névoa, pousada e trilha de grilos: inverno de cinema.',
  'passa-quatro': 'Silêncio da Mantiqueira entre uma curva e outra.',
  baependi: 'Fé e barro: sem pressa de se explicar.',
  'maria-da-fe': 'Frio, azeite e altitude o ano inteiro.',
  andradas: 'Serra de um lado, estrada do outro — e os dois cabem.',
  alfenas: 'Lago no entorno, estudo no centro.',
  aiuruoca: 'Pico do Papagaio no horizonte; o resto vira detalhe.',
  'bueno-brandao': 'Cachoeira atrás de cachoeira: o GPS é o barulho d’água.',
  camanducaia: 'Monte Verde no cartão; Camanducaia na assinatura.',
  campanha: 'Centro histórico de fatiota antiga, com orgulho.',
  'carmo-de-minas': 'Na Rota do Café, o aroma chega antes do menu.',
  itanhandu: 'Igreja na frente, Mantiqueira no fundo.',
  lambari: 'Cassino do Lago e ar de verão antigo.',
  'monte-siao': 'Porcelana azul e branca em cada vitrine.',
  'ouro-fino': 'Menino da Porteira na memória; a estrada ainda assobia.',
  'sao-lourenco': 'Águas e Maria Fumaça: viagem no tempo de propósito.',
  'tres-coracoes': 'Terra do Rei: o troféu na praça pede foto de família.',
}

export function getCityRareLine(cityId: string): string | null {
  const line = CITY_RARE_LINES[cityId]
  return line && line.trim().length > 0 ? line : null
}
