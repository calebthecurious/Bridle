import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { APP_NAME, APP_TIMEZONE } from '@/lib/app';

export default function Home() {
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
          <CardTitle>Theme check</CardTitle>
          <CardDescription>Dark by default. Tokens are CSS variables.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <dl className="grid grid-cols-2 gap-2 font-mono text-sm">
            <dt className="text-muted-foreground">--background</dt>
            <dd>#0A0A0F</dd>
            <dt className="text-muted-foreground">--accent</dt>
            <dd className="text-primary">#00D9C0</dd>
          </dl>
          <Button>Primary</Button>
        </CardContent>
      </Card>
    </main>
  );
}
