import Fastify from 'fastify'
import cors from '@fastify/cors'
import  {connectDB}  from './db/casandra'
import { EventRoutes } from './routes/events'

const app = Fastify({ logger: true })

async function start() {
    // Register CORS so Nuxt frontend can talk to this
    await app.register(cors, {
      origin: 'http://localhost:3000'
    })
  
    // Connect to Cassandra first
    await connectDB()
  
    // Register routes
    await app.register(EventRoutes)
  
    // Health check
    app.get('/health', async () => ({ status: 'ok' }))
  
    await app.listen({ port: 4000, host: '0.0.0.0' })
    console.log('Backend running on http://localhost:4000')
  }
  
  start().catch(console.error)

