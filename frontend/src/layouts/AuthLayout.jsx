import { BarChart3, QrCode, ShieldCheck } from "lucide-react";
import Logo from "@/components/shared/Logo";
import ThemeToggle from "@/components/shared/ThemeToggle";

const POINTS = [
  { icon: BarChart3, text: "See which links get clicked, and how they compare" },
  { icon: ShieldCheck, text: "Your links stay private to your account" },
  { icon: QrCode, text: "Pick your own short code or let us generate one" },
];

// Decorative bars: heights are fixed, not data.
const BARS = [32, 48, 40, 64, 56, 80, 72, 96];

export default function AuthLayout({ title, description, children, footer }) {
  return (
    <div className="grid min-h-svh lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-[oklch(0.2_0.04_230)] p-10 text-[oklch(0.96_0.01_200)] lg:flex">
        <div className="[&_a]:text-inherit">
          <Logo />
        </div>
        <div className="relative">
          <h2 className="max-w-md font-heading text-4xl leading-[1.1] font-semibold">
            Short links you can actually measure.
          </h2>
          <ul className="mt-8 space-y-4">
            {POINTS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-sm text-[oklch(0.86_0.02_210)]">
                <span className="flex size-8 items-center justify-center rounded-lg bg-white/10">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
        <div aria-hidden="true" className="flex h-32 items-end gap-3">
          {BARS.map((h, i) => (
            <div
              key={i}
              className="w-full rounded-t-md"
              style={{
                height: `${h}%`,
                background: i === BARS.length - 1 ? "var(--chart-2)" : "oklch(0.74 0.12 188 / 0.55)",
              }}
            />
          ))}
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute -top-24 -right-24 size-80 rounded-full bg-[oklch(0.74_0.12_188/0.18)] blur-3xl" />
      </aside>

      <div className="flex flex-col">
        <header className="flex items-center justify-between px-4 py-4 sm:px-6">
          <div className="lg:invisible"><Logo /></div>
          <ThemeToggle />
        </header>
        <main className="flex flex-1 items-center justify-center px-4 pb-16">
          <div className="w-full max-w-sm">
            <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
            <p className="mt-1.5 text-sm text-muted-foreground">{description}</p>
            <div className="mt-6 rounded-2xl border bg-card p-6 shadow-sm">{children}</div>
            <p className="mt-4 text-center text-sm text-muted-foreground">{footer}</p>
          </div>
        </main>
      </div>
    </div>
  );
}
