import { type FastifyInstance } from 'fastify'
import {
  insertActivityEvent,
  getEventsByUser,
  getEventsByUserAndType,
  getEventsByTimeRange,
  type EventType
} from '../db/queries'


export async function EventRoutes(app: FastifyInstance) {
    // POST /events — record a new event
    app.post<{
      Body: { user_id: string; event_type: EventType; metadata?: Record<string, unknown> }
    }>('/events', async (req, reply) => {
      const { user_id, event_type, metadata = {} } = req.body
  
      if (!user_id || !event_type) {
        return reply.status(400).send({ error: 'user_id and event_type are required' })
      }
  
      const event = await insertActivityEvent(user_id, event_type, metadata)
      return reply.status(201).send(event)
    })


    // GET /events/:userId — get feed for a user
    // Optional query params: ?type=purchase&limit=20
    app.get<{
      Params: { userId: string }
      Querystring: { type?: EventType; limit?: string; from?: string; to?: string }
    }>('/events/:userId', async (req, reply) => {
      const { userId } = req.params
      const { type, limit = '50', from, to } = req.query
  
      let events
  
      if (from && to) {
        events = await getEventsByTimeRange(userId, new Date(from), new Date(to))
      } else if (type) {
        events = await getEventsByUserAndType(userId, type, parseInt(limit))
      } else {
        events = await getEventsByUser(userId, parseInt(limit))
      }
  
      return reply.send({ events, count: events.length })
    })
}