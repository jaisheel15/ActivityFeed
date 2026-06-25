const BASE = 'http://localhost:4000'

export type EventType = 'page_view' | 'click' | 'purchase' | 'login' | 'logout'

export interface ActivityEvent {
  user_id: string
  event_id: string
  event_time: string
  event_type: EventType
  metadata: Record<string, unknown>
}

export const api = {
  async postEvent(userId: string, eventType: EventType, metadata = {}) {
    const res = await fetch(`${BASE}/events`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: userId, event_type: eventType, metadata })
    })
    return res.json()
  },

  async getEvents(userId: string, type?: EventType, limit = 50) {
    const params = new URLSearchParams({ limit: String(limit) })
    if (type) params.set('type', type)
    const res = await fetch(`${BASE}/events/${userId}?${params}`)
    return res.json() as Promise<{ events: ActivityEvent[]; count: number }>
  }
}