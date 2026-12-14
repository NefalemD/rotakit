import ws from 'ws'
import { neonConfig } from '@neondatabase/serverless'
import { PrismaNeon } from '@prisma/adapter-neon'
import { PrismaClient } from '../src/generated/prisma/client'

neonConfig.webSocketConstructor = ws

const adapter = new PrismaNeon({ connectionString: process.env.DATABASE_URL! })
const db = new PrismaClient({ adapter })

async function main() {
  try {
    const count = await db.person.count()
    console.log('✅ Datenbankverbindung OK — Personen in DB:', count)
  } catch (e: any) {
    console.error('❌ Fehler:', e.message)
  } finally {
    await db.$disconnect()
  }
}

main()
