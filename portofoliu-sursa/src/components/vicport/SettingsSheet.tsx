import { ArrowUpRight } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { PLATFORM_LINKS, setEffects3D, useEffects3D } from "@/lib/vicport";

interface SettingsSheetProps {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}

export function SettingsSheet({ open, onOpenChange }: SettingsSheetProps) {
  const fx = useEffects3D();
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full border-line bg-page sm:max-w-md" data-testid="settings-sheet">
        <SheetHeader className="border-b border-line p-6">
          <SheetTitle className="font-heading text-2xl font-bold tracking-tight">Setări</SheetTitle>
          <SheetDescription>Alege cum vrei să explorezi portofoliul.</SheetDescription>
        </SheetHeader>

        <div className="space-y-8 overflow-y-auto p-6">
          <div className="flex items-start justify-between gap-6 rounded-2xl border border-line bg-white p-5">
            <div>
              <p className="font-heading text-lg font-bold" id="fx-label">Efecte 3D</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Adâncime, parallax, dosare înclinate și tranziții cinematice. Dezactivează pentru o prezentare simplă, plată.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={fx}
              aria-labelledby="fx-label"
              onClick={() => setEffects3D(!fx)}
              data-testid="vicport-3d-effects-toggle"
              className={`relative h-8 w-14 shrink-0 rounded-full transition-colors duration-300 ${fx ? "bg-brand" : "bg-[#D8D2C5]"}`}
            >
              <span
                className={`absolute top-1 size-6 rounded-full bg-white shadow transition-transform duration-300 ${fx ? "translate-x-7" : "translate-x-1"}`}
              />
            </button>
          </div>
          <p className="-mt-5 font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground" data-testid="fx-state-label">
            Stare: {fx ? "activ" : "dezactivat"}
          </p>

          <div>
            <p className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">Platforma VicPort</p>
            <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
              {PLATFORM_LINKS.map((l) => (
                <li key={l.key}>
                  <a
                    href={l.href}
                    target="_blank"
                    rel="noreferrer"
                    data-testid={`settings-link-${l.key}`}
                    className="group flex items-center justify-between px-5 py-3.5 text-sm font-medium transition-colors duration-200 hover:bg-page"
                  >
                    {l.label}
                    <ArrowUpRight className="size-4 text-muted-foreground transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-brand" />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">Limbă: Română</p>
        </div>
      </SheetContent>
    </Sheet>
  );
}
