import { describe, expect, test } from 'bun:test'
import { when } from './format.js'

describe('when', () => {
  test('a day with no time stays that day in a zone behind UTC, never the evening before', () => {
    const zone = process.env.TZ
    process.env.TZ = 'America/Chicago'
    try {
      expect(when('2026-09-07')).toBe(new Date(2026, 8, 7).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }))
    } finally {
      process.env.TZ = zone
    }
  })
})
