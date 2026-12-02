import { useEffect, useState, useCallback } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './lib/supabase'
import { Auth } from './components/Auth'
import { TradeForm } from './components/TradeForm'
import { TradeList } from './components/TradeList'
import { Analytics } from './components/Analytics'
import { ManageTags } from './components/ManageTags'
import { downloadCsv, tradesToCsv } from './lib/csv'
import type { Trade } from './types'
import './App.css'

type Tab = 'log' | 'analytics'
type Mode = 'live' | 'training'

const MODE_STORAGE_KEY = 'trading-log-mode'

function loadStoredMode(): Mode {
  try {
    const stored = localStorage.getItem(MODE_STORAGE_KEY)
    return stored === 'training' ? 'training' : 'live'
  } catch {
    return 'live'
  }
}

function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [trades, setTrades] = useState<Trade[]>([])
  const [tradesLoading, setTradesLoading] = useState(false)
  const [tab, setTab] = useState<Tab>('log')
  const [showForm, setShowForm] = useState(false)
  const [editingTrade, setEditingTrade] = useState<Trade | null>(null)
  const [showManageTags, setShowManageTags] = useState(false)
  const [mode, setMode] = useState<Mode>(loadStoredMode)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setAuthLoading(false)
    })
    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
    })
    return () => listener.subscription.unsubscribe()
  }, [])

  const loadTrades = useCallback(async () => {
    if (!session) return
    setTradesLoading(true)
    const { data, error } = await supabase
      .from('trades')
      .select('*')
      .order('trade_date', { ascending: false })
      .order('trade_time', { ascending: false })
    if (!error && data) setTrades(data as Trade[])
    setTradesLoading(false)
  }, [session])

  useEffect(() => {
    loadTrades()
  }, [loadTrades])

  const selectMode = (next: Mode) => {
    setMode(next)
    try {
      localStorage.setItem(MODE_STORAGE_KEY, next)
    } catch {
      // ignore — mode just won't persist across reloads
    }
  }

  const handleExport = () => {
    const date = new Date().toISOString().slice(0, 10)
    downloadCsv(`trading-log-${date}.csv`, tradesToCsv(trades))
  }

  if (authLoading) return <div className="centered">Loading…</div>
  if (!session) return <Auth />

  // Training-ness is read client-side so the log still works even before the
  // is_training migration has been run — every trade just reads as "live".
  const visibleTrades = trades.filter((t) => (t.is_training ?? false) === (mode === 'training'))

  return (
    <div className={`app ${mode === 'training' ? 'training-mode' : ''}`}>
      <header className="app-header">
        <div className="app-header-top">
          <h1>Trading Log</h1>
          <div className="header-actions">
            <button className="icon-btn" onClick={handleExport} aria-label="Export CSV">
              ⬇
            </button>
            <button
              className="icon-btn"
              onClick={() => setShowManageTags(true)}
              aria-label="Manage tags"
            >
              ⚙
            </button>
            <button className="text-btn" onClick={() => supabase.auth.signOut()}>
              Sign out
            </button>
          </div>
        </div>
        <div className="mode-toggle">
          <button className={mode === 'live' ? 'active' : ''} onClick={() => selectMode('live')}>
            Live
          </button>
          <button className={mode === 'training' ? 'active' : ''} onClick={() => selectMode('training')}>
            Training
          </button>
        </div>
      </header>

      <main className="app-main">
        {showManageTags ? (
          <ManageTags userId={session.user.id} onClose={() => setShowManageTags(false)} />
        ) : showForm || editingTrade ? (
          <TradeForm
            userId={session.user.id}
            trade={editingTrade ?? undefined}
            isTraining={mode === 'training'}
            onSaved={() => {
              setShowForm(false)
              setEditingTrade(null)
              loadTrades()
            }}
            onCancel={() => {
              setShowForm(false)
              setEditingTrade(null)
            }}
          />
        ) : tab === 'log' ? (
          tradesLoading ? (
            <p className="empty-state">Loading trades…</p>
          ) : (
            <TradeList
              trades={visibleTrades}
              onChanged={loadTrades}
              onEdit={setEditingTrade}
              emptyMessage={
                mode === 'training'
                  ? 'No practice trades yet. Tap "+ Log trade" to add one from your replay/practice session.'
                  : undefined
              }
            />
          )
        ) : (
          <Analytics trades={visibleTrades} />
        )}
      </main>

      {!showForm && !editingTrade && !showManageTags && (
        <nav className="bottom-nav">
          <button className={tab === 'log' ? 'active' : ''} onClick={() => setTab('log')}>
            Log
          </button>
          <button className="fab" onClick={() => setShowForm(true)}>
            +
          </button>
          <button className={tab === 'analytics' ? 'active' : ''} onClick={() => setTab('analytics')}>
            Analytics
          </button>
        </nav>
      )}
    </div>
  )
}

export default App
