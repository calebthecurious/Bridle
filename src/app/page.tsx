import { redirect } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { signOut } from '@/app/auth/actions';
import { createClient } from '@/lib/supabase/server';
import { APP_NAME, APP_TIMEZONE } from '@/lib/app';

export default async function Home() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Middleware already gates this route; this is defence in depth, not a substitute.
  if (!user) redirect('/login');

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 p-8">
      <div className="flex flex-col items-center gap-3 text-center">
        <Badge variant="outline" className="border-primary/40 text-primary">
          {APP_TIMEZONE}
        </Badge>
        <h1 className="text-primary text-6xl font-semibold tracking-tight">{APP_NAME}</h1>
        <p className="text-muted-foreground max-w-md text-balance">
          Racing analysis and bet discipline.
        </p>
      </div>

      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Signed in</CardTitle>
          <CardDescription>This page is behind the auth middleware.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 font-mono text-sm">
            <dt className="text-muted-foreground">email</dt>
            <dd data-testid="user-email" className="text-primary break-all">
              {user.email}
            </dd>
            <dt className="text-muted-foreground">user id</dt>
            <dd className="break-all">{user.id}</dd>
          </dl>

          <form action={signOut}>
            <Button type="submit" variant="secondary" className="w-full">
              Sign out
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
