import { Logo } from "@/components/logo";

export function PageHeader({ title, note, children }: { title: string; note?: string; children?: React.ReactNode }) {
  return (
    <header className="flex items-start justify-between gap-3 px-4 pt-5 pb-3">
      <div>
        <Logo size="sm" />
        <h1 className="mt-3 text-3xl font-bold">{title}</h1>
        {note ? <p className="font-hand text-xl text-muted-foreground">{note}</p> : null}
      </div>
      {children}
    </header>
  );
}
