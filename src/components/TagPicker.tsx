import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { TAG_CATEGORIES, TAG_CATEGORY_LABELS } from '../lib/tags'
import type { TagOption } from '../types'

interface Props {
  selected: string[]
  onChange: (next: string[]) => void
}

export function TagPicker({ selected, onChange }: Props) {
  const [options, setOptions] = useState<TagOption[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase
      .from('tag_options')
      .select('*')
      .order('label', { ascending: true })
      .then(({ data }) => {
        if (data) setOptions(data as TagOption[])
        setLoading(false)
      })
  }, [])

  const toggle = (label: string) => {
    onChange(selected.includes(label) ? selected.filter((l) => l !== label) : [...selected, label])
  }

  if (loading) return null

  if (options.length === 0) {
    return (
      <p className="tag-hint">
        No tags yet — add some from the gear icon in the header, then they'll show up here to tap.
      </p>
    )
  }

  return (
    <div className="tag-picker">
      {TAG_CATEGORIES.map((category) => {
        const categoryOptions = options.filter((o) => o.category === category)
        if (categoryOptions.length === 0) return null
        return (
          <div key={category} className="tag-group">
            <span className="tag-group-label">{TAG_CATEGORY_LABELS[category]}</span>
            <div className="chip-row">
              {categoryOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`chip ${selected.includes(opt.label) ? 'selected' : ''}`}
                  onClick={() => toggle(opt.label)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}
