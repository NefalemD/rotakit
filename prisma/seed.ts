import 'dotenv/config'
import { db } from '../src/lib/db/client'
import { resetDemoOrganisation } from '../src/lib/demo'

async function main() {
  const { org, admin } = await resetDemoOrganisation()
  console.log(`Seed complete: "${org.name}" (slug: ${org.slug}), Admin: ${admin.email}`)
}

main()
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
  .finally(async () => {
    await db.$disconnect()
  })
