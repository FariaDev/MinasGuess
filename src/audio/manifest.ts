export const AUDIO_ASSETS = {
  botao_click: '/audio/mg_audio_botao_click.mp3',
  selecionar_resposta: '/audio/mg_audio_selecionar_resposta.mp3',
  transicao_tela: '/audio/mg_audio_transicao_tela.mp3',
  vitoria_curta: '/audio/mg_audio_vitoria_curta.mp3',
  vitoria_final: '/audio/mg_audio_vitoria_final.mp3',
  derrota_curta: '/audio/mg_audio_derrota_curta.mp3',
  derrota_suspense: '/audio/mg_audio_derrota_suspense.mp3',
  derrota_final: '/audio/mg_audio_derrota_final.mp3',
} as const

export type AudioAssetName = keyof typeof AUDIO_ASSETS
export type SemanticCue = 'click' | 'select' | 'transition' | 'victory' | 'finalVictory' | 'defeat' | 'finalDefeat' | 'suspenseDefeat' | 'timeout' | 'selectVictory' | 'selectDefeat'

export const CUE_MAP: Readonly<Record<SemanticCue, readonly AudioAssetName[]>> = {
  click: ['botao_click'],
  select: ['selecionar_resposta'],
  transition: ['transicao_tela'],
  victory: ['vitoria_curta'],
  finalVictory: ['vitoria_final'],
  defeat: ['derrota_curta'],
  finalDefeat: ['derrota_final'],
  suspenseDefeat: ['derrota_suspense'],
  timeout: ['derrota_suspense'],
  selectVictory: ['vitoria_curta'],
  selectDefeat: ['derrota_curta'],
}
