import { useEffect, useState } from 'react'
import api from '@/lib/api'
import { useWorkContextStore } from '@/store/workContext'

export type StalenessWarning = {
  code: string
  level: 'warn' | 'info'
  message: string
}

export type ContextStalenessState = {
  staleness?: {
    insightStale?: boolean
    personaStale?: boolean
    productMismatch?: boolean
  }
  warnings: StalenessWarning[]
  loading: boolean
}

export function useContextStaleness(): ContextStalenessState {
  const { productAssetId, personaAssetId, hydrated } = useWorkContextStore()
  const [warnings, setWarnings] = useState<StalenessWarning[]>([])
  const [staleness, setStaleness] = useState<ContextStalenessState['staleness']>()
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!hydrated || !productAssetId) {
      setWarnings([])
      setStaleness(undefined)
      return
    }

    let cancelled = false
    setLoading(true)
    api.get('/assets/research/context-staleness', {
      params: {
        productAssetId,
        personaAssetId: personaAssetId || undefined,
      },
    })
      .then(res => {
        if (cancelled) return
        setWarnings(Array.isArray(res.data?.warnings) ? res.data.warnings : [])
        setStaleness(res.data?.staleness)
      })
      .catch(() => {
        if (cancelled) return
        setWarnings([])
        setStaleness(undefined)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => { cancelled = true }
  }, [hydrated, productAssetId, personaAssetId])

  return { staleness, warnings, loading }
}
