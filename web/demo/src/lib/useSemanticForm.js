
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useState, useCallback } from 'react'
import { analyzeText } from './analyzeText.js'


export function useSemanticForm({ schema, semanticFields = [], onSemanticResult }) {
  const form = useForm({
    resolver: zodResolver(schema),
  })

  const watchedValues = useWatch({ control: form.control })

  const [semanticResults, setSemanticResults] = useState({})

  const getSemanticResult = useCallback((fieldName) => {
    if (!semanticFields.includes(fieldName)) return null

    const text = watchedValues?.[fieldName] ?? ''

    if (text.length < 8) return null

    const result = analyzeText(text)

    setSemanticResults((prev) => ({ ...prev, [fieldName]: result }))
    if (onSemanticResult) {
      onSemanticResult(fieldName, result)
    }

    return result
  }, [watchedValues, semanticFields, onSemanticResult])

  return {
    ...form,                 
    semanticResults,         
    getSemanticResult,       
    analyzeField: analyzeText, 
  }
}
