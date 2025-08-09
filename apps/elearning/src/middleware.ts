import { NextResponse, type MiddlewareConfig, type NextMiddleware, type NextRequest } from 'next/server'

import { findUser } from '@/lib/api/users'
import { createReset, isAuthRequest } from '@/lib/api/utils'
import { createDatabase } from '@/lib/db/server'
import { DatabaseError, PostgRESTCode } from '@/lib/db/utils'
import { Route } from '@/lib/navigation'
import { setEncryptedCookie } from '@/lib/storage/server'

const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY

if (!ENCRYPTION_KEY) {
  throw new Error('ENCRYPTION_KEY is not set')
}

export const config: MiddlewareConfig = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|manifest.json|.*.webmanifest|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}

export const middleware: NextMiddleware = async (request: NextRequest) => {
  const next = NextResponse.next({ request: { headers: request.headers } })
  const isAuth = isAuthRequest(request)
  const resetUser = createReset(request, next, 'user')

  try {
    let response = next

    const db = await createDatabase(() => {
      response = NextResponse.next({ request })
    })

    const { data, error } = await db.auth.getUser()
    if (error) throw error
    if (!data?.user.id) throw new DatabaseError(PostgRESTCode.INVALID_CREDENTIALS)

    const user = await findUser(db, data.user.id)
    await setEncryptedCookie('user', user)

    if (isAuth) return NextResponse.redirect(new URL(Route.Home, request.url))

    return response
  } catch {
    await resetUser()
    return next
  }
}
