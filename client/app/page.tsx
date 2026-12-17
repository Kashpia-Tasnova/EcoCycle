
export default function Home() {
  return (
    <main className="min-h-screen bg-background p-10">
      <h1 className="font-heading text-4xl font-bold text-primary">
        Welcome to EcoCycle
      </h1>

      <p className="mt-3 text-muted-foreground">
        Smarter Waste. Greener Future.
      </p>

      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-xl bg-primary p-8 text-primary-foreground">
          <h2 className="font-heading text-xl font-semibold">Primary</h2>
          <p>#284615</p>
        </div>

        <div className="rounded-xl bg-secondary p-8 text-secondary-foreground">
          <h2 className="font-heading text-xl font-semibold">Secondary</h2>
          <p>#556349</p>
        </div>

        <div className="rounded-xl bg-accent p-8 text-accent-foreground">
          <h2 className="font-heading text-xl font-semibold">Accent</h2>
          <p>#B45309</p>
        </div>

        <div className="rounded-xl border bg-card p-8 text-card-foreground">
          <h2 className="font-heading text-xl font-semibold">Card</h2>
          <p>White surface</p>
        </div>

        <div className="rounded-xl bg-muted p-8 text-foreground">
          <h2 className="font-heading text-xl font-semibold">Muted</h2>
          <p>#F5F4EF</p>
        </div>

        <div className="rounded-xl bg-surface-container p-8 text-foreground">
          <h2 className="font-heading text-xl font-semibold">Surface</h2>
          <p>#EFEEE9</p>
        </div>
      </div>
    </main>
  );
}
