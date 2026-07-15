import { type NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/middleware';

export async function middleware(request: NextRequest) {
  return await updateSession(request);
}

export const config = {
  matcher: [
    /*
     * Every PAGE except static assets and image files. Auth is deny-by-default:
     * the page exceptions live here and in PUBLIC_ROUTES, nowhere else.
     *
     * /api is excluded on purpose: this middleware REDIRECTS unauthenticated
     * requests to /login, which is right for a page but wrong for an API (a client
     * wants a JSON 401, not an HTML login page). Every /api route authenticates
     * itself via createRouteClient and returns 401 — so /api stays deny-by-default
     * inside each handler, just not here.
     */
    '/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
  ],
};
