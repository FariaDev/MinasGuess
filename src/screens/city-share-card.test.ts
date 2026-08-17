import { describe, expect, it } from 'vitest'
import { buildCityShareCardModel } from './city-share-card'

describe('city share card model', () => {
  it('puts the discovered city on the stamp', () => {
    const model = buildCityShareCardModel({
      name: 'Santa Rita do Sapucaí',
      curiosity: 'Santa Rita do Sapucaí reúne o Santuário e o Inatel.',
    })

    expect(model).toEqual({
      brand: 'MinasGuess',
      eyebrow: 'Carimbo conquistado',
      cityName: 'Santa Rita do Sapucaí',
      seal: 'SR',
      curiosity: 'Santa Rita do Sapucaí reúne o Santuário e o Inatel.',
      tagline: 'Você reconhece Minas só de olhar?',
    })
  })
})
