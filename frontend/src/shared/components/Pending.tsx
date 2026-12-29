export function Pending({ title }: { title: string }) {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <p className="text-sm font-medium text-teal-800">
        HackFusion / Development
      </p>
      <h1 className="my-3 text-3xl font-semibold">{title}</h1>
      <p>Awaiting implementation.</p>
    </main>
  );
}
