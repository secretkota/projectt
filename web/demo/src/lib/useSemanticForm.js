import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { analyzeText } from './analyzeText.js'

export function useSemanticForm({ schema }) {
  const form = useForm({
    resolver: zodResolver(schema),
  })

  return {
    ...form,
    analyzeField: analyzeText,
  }
}
