import { useContext } from 'react'
import { VoiceContext } from './VoiceContextValue.js'
export * from './VoiceContext.jsx'

export function useVoice() {
  const context = useContext(VoiceContext)
  if (!context) throw new Error('useVoice must be used within VoiceProvider')
  return context
}
