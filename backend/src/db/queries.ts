import { v4 as uuidv4, v1 as uuidv1 } from 'uuid'
import client from './casandra'

export type EventType = 'login' | 'logout' | 'purchase' | 'page_view' | 'click'

export interface ActivityEvent{
    user_id: string
    event_id: string
    event_time: Date
    event_type: EventType
    metadata: Record<string, unknown>
}

export async function insertActivityEvent(user_id: string, event_type: EventType, metadata: Record<string, unknown>): Promise<ActivityEvent> {
    const event_id = uuidv4()
    const event_time = new Date()

    const batch = [
        {
          query: `INSERT INTO events_by_user 
                  (user_id, event_time, event_id, event_type, metadata)
                  VALUES (?, ?, ?, ?, ?)
                  USING TTL 2592000`,  // auto-delete after 30 days
          params: [user_id, event_time, event_id, event_type, JSON.stringify(metadata)]
        },
        {
          query: `INSERT INTO events_by_user_and_type
                  (user_id, event_type, event_time, event_id, metadata)
                  VALUES (?, ?, ?, ?, ?)
                  USING TTL 2592000`,
          params: [user_id, event_type, event_time, event_id, JSON.stringify(metadata)]
        }
      ]

      await client.batch(batch, { prepare: true })

      return { user_id: user_id, event_id: event_id, event_time: event_time, event_type: event_type, metadata: metadata }
}

export async function getEventsByUser(
    userId: string,
    limit: number = 50
  ): Promise<ActivityEvent[]> {
    const query = `
      SELECT user_id, event_time, event_id, event_type, metadata
      FROM events_by_user
      WHERE user_id = ?
      LIMIT ?
    `
    const result = await client.execute(query, [userId, limit], { prepare: true })
  
    return result.rows.map(row => ({
      user_id: row.user_id,
      event_id: row.event_id,
      event_time: row.event_time,
      event_type: row.event_type as EventType,
      metadata: JSON.parse(row.metadata || '{}')
    }))
  }


  // GET last N events for a user, filtered by type
// Uses the second table — partition key is (user_id, event_type)
export async function getEventsByUserAndType(
  userId: string,
  eventType: EventType,
  limit: number = 50
): Promise<ActivityEvent[]> {
  const query = `
    SELECT user_id, event_time, event_id, event_type, metadata
    FROM events_by_user_and_type
    WHERE user_id = ? AND event_type = ?
    LIMIT ?
  `
  const result = await client.execute(
    query,
    [userId, eventType, limit],
    { prepare: true }
  )

  return result.rows.map(row => ({
    user_id: row.user_id,
    event_id: row.event_id,
    event_time: row.event_time,
    event_type: row.event_type as EventType,
    metadata: JSON.parse(row.metadata || '{}')
  }))
}

// GET events in a time range
export async function getEventsByTimeRange(
  userId: string,
  from: Date,
  to: Date
): Promise<ActivityEvent[]> {
  const query = `
    SELECT user_id, event_time, event_id, event_type, metadata
    FROM events_by_user
    WHERE user_id = ?
      AND event_time >= ?
      AND event_time <= ?
  `
  const result = await client.execute(query, [userId, from, to], { prepare: true })

  return result.rows.map(row => ({
    user_id: row.user_id,
    event_id: row.event_id,
    event_time: row.event_time,
    event_type: row.event_type as EventType,
    metadata: JSON.parse(row.metadata || '{}')
  }))
}