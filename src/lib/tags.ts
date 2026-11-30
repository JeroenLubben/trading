import type { TagCategory } from '../types'

export const TAG_CATEGORIES: TagCategory[] = ['mistake', 'setup', 'mindset', 'market']

export const TAG_CATEGORY_LABELS: Record<TagCategory, string> = {
  mistake: 'Mistakes / lessons',
  setup: 'Setup / strategy',
  mindset: 'Mindset / emotion',
  market: 'Market conditions',
}

export const STARTER_TAGS: Record<TagCategory, string[]> = {
  mistake: ['Moved stop loss', 'FOMO entry', 'Oversized position', 'Revenge trade', 'No plan', 'Chased entry'],
  setup: ['Breakout', 'Pullback', 'Reversal', 'Range play', 'News-driven'],
  mindset: ['Confident', 'Anxious', 'Bored', 'Tilted', 'Calm', 'Tired'],
  market: ['Trending', 'Choppy', 'High volatility', 'Low volume', 'News event'],
}
