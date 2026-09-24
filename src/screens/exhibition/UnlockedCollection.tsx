import { useEffect, useState } from 'react'
import { loadAttributionBundle } from '../../content/attribution-loader'
import { loadContentManifest } from '../../content/content-manifest'
import type { AttributionBundle, ContentManifest } from '../../content/schema'
import type { CityTravelIntent, TravelIntentProgress } from '../../persistence/travel-intent'
import { Collection } from '../Collection'
import { fullyUnlockedCollection } from './unlocked-collection'

const EMPTY_TRAVEL_INTENT: TravelIntentProgress = { version: 1, intents: {} }

export default function UnlockedCollection() {
  const [data, setData] = useState<{ content: ContentManifest; credits: AttributionBundle } | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let active = true
    Promise.all([loadContentManifest(), loadAttributionBundle()]).then(([content, credits]) => {
      if (active) setData({ content, credits })
    }).catch(() => {
      if (active) setFailed(true)
    })
    return () => {
      active = false
    }
  }, [])

  if (!data) {
    return <main role="status">
      <h1>{failed ? 'Não foi possível abrir a coleção.' : 'Abrindo o álbum…'}</h1>
      {failed ? <button onClick={() => window.location.reload()} type="button">Tentar novamente</button> : null}
    </main>
  }

  return <UnlockedCollectionAlbum content={data.content} credits={data.credits} />
}

function UnlockedCollectionAlbum({
  content,
  credits,
}: Readonly<{
  content: ContentManifest
  credits: AttributionBundle
}>) {
  const unlocked = fullyUnlockedCollection(content)
  const [travelIntent, setTravelIntent] = useState(EMPTY_TRAVEL_INTENT)

  const updateIntent = (cityId: string, intent: CityTravelIntent | null) => {
    setTravelIntent((current) => {
      const intents = { ...current.intents }
      if (intent) intents[cityId] = intent
      else delete intents[cityId]
      return { version: 1, intents }
    })
  }

  return <div data-testid="unlocked-collection">
    <Collection
      attributionBundle={credits}
      content={content}
      fetimons={unlocked.fetimons}
      travel={unlocked.travel}
      travelIntent={travelIntent}
      achievements={unlocked.achievements}
      secrets={unlocked.secrets}
      onBack={() => {
        window.location.assign('/')
      }}
      onPlay={() => {
        window.location.assign('/?screen=modes')
      }}
      onTravelIntentChange={updateIntent}
    />
  </div>
}
