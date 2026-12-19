import { Card } from "@/components/ui";

export function ComingSoon({ phase, children }: { phase: number; children: string }) {
  return (
    <Card className="flex flex-col items-center gap-2 py-12 text-center">
      <span className="text-muted text-sm font-medium">Aşama {phase}</span>
      <p className="max-w-md">{children}</p>
    </Card>
  );
}
