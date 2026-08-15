import { describe, expect, it, vi } from 'vitest'

import { accountUsageLabel, fetchAccountUsage } from './statusbar'

const snapshot = {
  available: true,
  details: [],
  fetched_at: '2026-08-15T00:00:00Z',
  plan: 'Pro',
  provider: 'openai-codex',
  rendered_lines: [],
  source: 'codex',
  title: 'Account limits',
  unavailable_reason: null,
  windows: [{ detail: null, label: '5 hour', reset_at: null, used_percent: 25 }]
}

describe('accountUsageLabel', () => {
  it('shows the first numeric account window as provider remaining percent', () => {
    expect(accountUsageLabel(snapshot)).toBe('Codex 75%')
  })

  it('hides unavailable or non-numeric snapshots', () => {
    expect(accountUsageLabel({ ...snapshot, available: false })).toBe('')
    expect(accountUsageLabel({ ...snapshot, windows: [{ ...snapshot.windows[0], used_percent: null }] })).toBe('')
  })

  it('normalizes custom provider slugs', () => {
    expect(accountUsageLabel({ ...snapshot, provider: 'custom:my-provider_api' })).toBe('My Provider Api 75%')
  })
})

describe('fetchAccountUsage', () => {
  it('requests usage with only the active session identity', async () => {
    const requestGateway = vi.fn(async () => snapshot)

    await expect(fetchAccountUsage(requestGateway, 'session-1')).resolves.toEqual(snapshot)
    expect(requestGateway).toHaveBeenCalledWith('account.usage', { session_id: 'session-1' })
  })

  it('fails closed when the gateway cannot provide account usage', async () => {
    const requestGateway = vi.fn(async () => {
      throw new Error('offline')
    })

    await expect(fetchAccountUsage(requestGateway, 'session-1')).resolves.toBeNull()
  })
})
