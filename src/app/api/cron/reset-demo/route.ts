import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { resetDemoOrganisation } from '@/lib/demo'

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET
  if (process.env.NODE_ENV === 'production' && !secret) {
    return NextResponse.json({ error: 'CRON_SECRET not configured' }, { status: 500 })
  }

  if (secret) {
    const auth = request.headers.get('authorization')
    if (auth !== `Bearer ${secret}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
  }

  const { org } = await resetDemoOrganisation()
  return NextResponse.json({ ok: true, slug: org.slug })
}
