'use server'

import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db/client'
import { requireOrgAdmin } from '@/lib/auth/org-context'
import crypto from 'crypto'

export async function generiereTeamLink(orgSlug: string): Promise<void> {
  const { organisation } = await requireOrgAdmin(orgSlug)
  const token = crypto.randomBytes(32).toString('hex')
  await db.teamLink.upsert({
    where: { organisationId: organisation.id },
    update: { token },
    create: { organisationId: organisation.id, token },
  })
  revalidatePath(`/admin/${orgSlug}/planung`)
}

export async function widerrufeTeamLink(orgSlug: string): Promise<void> {
  const { organisation } = await requireOrgAdmin(orgSlug)
  await db.teamLink.deleteMany({ where: { organisationId: organisation.id } })
  revalidatePath(`/admin/${orgSlug}/planung`)
}
