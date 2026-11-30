import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { STARTER_TAGS, TAG_CATEGORIES, TAG_CATEGORY_LABELS } from '../lib/tags'
import type { TagCategory, TagOption } from '../types'

interface Props {
  userId: string
  onClose: () => void
}

export function ManageTags({ userId, onClose }: Props) {
  const [options, setOptions] = useState<TagOption[]>([])
  const [loading, setLoading] = useState(true)
  const [newLabels, setNewLabels] = useState<Record<TagCategory, string>>({
    mistake: '',
    setup: '',
    mindset: '',
    market: '',
  })

  const load = async () => {
    setLoading(true)
    const { data } = await supabase.from('tag_options').select('*').order('label', { ascending: true })
    if (data) setOptions(data as TagOption[])
    setLoading(false)
  }

  useEffect(() => {
    load()
  }, [])

  const addTag = async (category: TagCategory, label: string) => {
    const trimmed = label.trim()
    if (!trimmed) return
    const { error } = await supabase.from('tag_options').insert({ user_id: userId, category, label: trimmed })
    if (error) {
      alert(error.message)
      return
    }
    setNewLabels((l) => ({ ...l, [category]: '' }))
    load()
  }

  const deleteTag = async (id: string) => {
    const { error } = await supabase.from('tag_options').delete().eq('id', id)
    if (error) {
      alert(error.message)
      return
    }
    load()
  }

  const addStarterSet = async () => {
    const rows = TAG_CATEGORIES.flatMap((category) =>
      STARTER_TAGS[category].map((label) => ({ user_id: userId, category, label })),
    )
    const { error } = await supabase.from('tag_options').insert(rows)
    if (error) {
      alert(error.message)
      return
    }
    load()
  }

  return (
    <div className="manage-tags">
      <div className="manage-tags-header">
        <h2>Manage tags</h2>
        <button type="button" className="secondary" onClick={onClose}>
          Done
        </button>
      </div>

      {!loading && options.length === 0 && (
        <button type="button" className="starter-btn" onClick={addStarterSet}>
          + Add starter set of tags
        </button>
      )}

      {TAG_CATEGORIES.map((category) => {
        const categoryOptions = options.filter((o) => o.category === category)
        return (
          <section key={category} className="tag-category-section">
            <h3>{TAG_CATEGORY_LABELS[category]}</h3>
            <div className="chip-row">
              {categoryOptions.map((opt) => (
                <span key={opt.id} className="chip removable">
                  {opt.label}
                  <button type="button" onClick={() => deleteTag(opt.id)} aria-label={`Remove ${opt.label}`}>
                    ×
                  </button>
                </span>
              ))}
            </div>
            <form
              className="add-tag-form"
              onSubmit={(e) => {
                e.preventDefault()
                addTag(category, newLabels[category])
              }}
            >
              <input
                type="text"
                placeholder="New tag…"
                value={newLabels[category]}
                onChange={(e) => setNewLabels((l) => ({ ...l, [category]: e.target.value }))}
              />
              <button type="submit">Add</button>
            </form>
          </section>
        )
      })}
    </div>
  )
}
