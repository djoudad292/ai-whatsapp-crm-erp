import Link from "next/link";
import {
  Check,
  CheckCheck,
  MessagesSquare,
  MoreVertical,
  Package,
  Paperclip,
  Phone,
  SendHorizontal,
  ShieldCheck,
} from "lucide-react";

const FEATURES = [
  {
    icon: MessagesSquare,
    title: "Conversations",
    body: "Every Telegram thread, its messages and the customer behind it, in one place.",
  },
  {
    icon: Package,
    title: "Orders",
    body: "Orders created from chat, with stock checks, totals and Odoo sync status.",
  },
  {
    icon: ShieldCheck,
    title: "Approvals",
    body: "High-value or risky actions wait for a human sign-off before anything ships.",
  },
];

const HIGHLIGHTS = [
  "Live Telegram bot channel",
  "AI order + inquiry workflow",
  "Human approvals & audit log",
];

export default function Home() {
  return (
    <div className="pub min-h-screen">
      <header className="sticky top-0 z-40 border-b border-[var(--pub-line)] bg-[var(--pub-bg)]">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex shrink-0 items-baseline gap-2.5">
            <img src="/logo.png" alt="" className="h-8 w-8 self-center rounded-lg" />
            <span className="whitespace-nowrap text-[15px] font-semibold tracking-tight text-[var(--pub-ink)]">
              Telegram CRM
            </span>
            <span className="hidden whitespace-nowrap text-[11px] text-[var(--pub-ink-3)] sm:inline">
              AI · CRM · ERP
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
            <Link
              href="/try"
              className="whitespace-nowrap px-2 py-2 text-[13px] text-[var(--pub-ink-2)] hover:text-[var(--pub-ink)]"
            >
              Try it
            </Link>
            <Link
              href="/login"
              className="hidden whitespace-nowrap rounded-md border border-[var(--pub-line-strong)] px-3 py-2 text-[13px] font-medium text-[var(--pub-ink)] hover:bg-[var(--pub-panel)] sm:inline-block"
            >
              Log in
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-6xl px-4 pb-14 pt-12 sm:px-6 sm:pb-20 sm:pt-16">
          <div className="grid items-start gap-12 lg:grid-cols-12 lg:gap-10">
            {/* Editorial copy column */}
            <div className="lg:col-span-6 lg:pt-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--pub-ink-2)]">
                Telegram · CRM · ERP
              </p>
              <h1 className="mt-4 font-display text-[38px] font-semibold leading-[1.08] tracking-tight text-[var(--pub-ink)] sm:text-[54px]">
                Turn Telegram messages into orders, customers and ERP records.
              </h1>
              <p className="mt-5 max-w-xl text-[16px] leading-relaxed text-[var(--pub-ink-2)]">
                An AI agent on Telegram checks live stock, creates real orders
                and captures leads. Tricky cases go to a human, with approvals
                and audit logged.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <Link
                  href="/try"
                  className="inline-flex items-center justify-center rounded-md bg-[var(--pub-accent)] px-5 py-3 text-[15px] font-medium text-white hover:bg-[var(--pub-accent-dark)]"
                >
                  Try the demo. No signup needed.
                </Link>
                <Link
                  href="/login"
                  className="inline-flex items-center justify-center rounded-md border border-[var(--pub-line-strong)] bg-[var(--pub-panel)] px-5 py-3 text-[15px] font-medium text-[var(--pub-ink)] hover:border-[var(--pub-ink)]"
                >
                  Open the dashboard
                </Link>
                <a
                  href="https://t.me/DjaouadcrmBot"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center rounded-md border border-[var(--pub-line-strong)] bg-[var(--pub-panel)] px-5 py-3 text-[15px] font-medium text-[var(--pub-ink)] hover:border-[var(--pub-ink)]"
                >
                  Open @DjaouadcrmBot
                </a>
              </div>

              <ul className="mt-9 space-y-2.5 text-[13.5px] text-[var(--pub-ink-2)]">
                {HIGHLIGHTS.map((item) => (
                  <li key={item} className="flex items-center gap-2.5">
                    <Check size={15} aria-hidden="true" className="shrink-0 text-[#229ed9]" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            {/* Telegram window mock: illustrative UI built from divs */}
            <div className="lg:col-span-6">
              <div
                className="overflow-hidden rounded-[18px] border border-[var(--pub-line-strong)] bg-white"
                role="img"
                aria-label="Illustration of a Telegram conversation with the Djaouad CRM bot: a customer orders two units of Product A and the bot confirms order ORD-1797, total 50.00 USD."
              >
                {/* Window chrome */}
                <div className="flex items-center gap-3 border-b border-[var(--pub-line)] bg-white px-4 py-3">
                  <img src="/logo.png" alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-semibold leading-tight text-[var(--pub-ink)]">
                      Djaouad CRM
                    </p>
                    <p className="text-[12px] leading-tight text-[var(--pub-ink-3)]">bot</p>
                  </div>
                  <Phone size={18} aria-hidden="true" className="shrink-0 text-[var(--pub-ink-3)]" />
                  <MoreVertical size={18} aria-hidden="true" className="shrink-0 text-[var(--pub-ink-3)]" />
                </div>

                {/* Wallpaper + bubbles */}
                <div className="tg-wallpaper space-y-2.5 px-4 py-5 sm:px-5">
                  <div className="flex justify-center">
                    <span className="rounded-full bg-white px-3 py-1 text-[11px] font-medium text-[var(--pub-ink-2)]">
                      Today
                    </span>
                  </div>

                  <div className="ml-auto max-w-[82%] w-fit rounded-[14px] rounded-br-[4px] bg-[#effdde] px-3 py-2">
                    <p className="text-[14px] leading-snug text-[#17301f]">I want 2x Product A</p>
                    <p className="mt-1 flex items-center justify-end gap-1 text-[11px] text-[var(--pub-ink-3)]">
                      09:41
                      <CheckCheck size={16} aria-hidden="true" className="shrink-0 text-[#229ed9]" />
                    </p>
                  </div>

                  <div className="max-w-[82%] w-fit rounded-[14px] rounded-bl-[4px] bg-white px-3 py-2">
                    <p className="text-[14px] leading-snug text-[var(--pub-ink)]">
                      Product A (A-001): 93 in stock, price 25.00. Creating your order now...
                    </p>
                    <p className="mt-1 text-right text-[11px] text-[var(--pub-ink-3)]">09:41</p>
                  </div>

                  <div className="max-w-[82%] w-fit rounded-[14px] rounded-bl-[4px] bg-white px-3 py-2">
                    <p className="text-[14px] leading-snug text-[var(--pub-ink)]">
                      Order ORD-1797… created successfully. Total: 50.00 USD
                    </p>
                    <p className="mt-1 text-right text-[11px] text-[var(--pub-ink-3)]">09:42</p>
                  </div>
                </div>

                {/* Input pill */}
                <div className="flex items-center gap-2.5 border-t border-[var(--pub-line)] bg-white px-3 py-3">
                  <div className="flex min-w-0 flex-1 items-center justify-between rounded-full border border-[var(--pub-line)] bg-[var(--pub-bg)] px-4 py-2.5">
                    <span className="truncate text-[13.5px] text-[var(--pub-ink-3)]">Message</span>
                    <Paperclip size={17} aria-hidden="true" className="shrink-0 text-[var(--pub-ink-3)]" />
                  </div>
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--pub-accent)]" aria-hidden="true">
                    <SendHorizontal size={17} className="text-white" />
                  </span>
                </div>
              </div>
              <p className="mt-3 text-[12px] leading-relaxed text-[var(--pub-ink-3)]">
                Example chat with @DjaouadcrmBot.
              </p>
            </div>
          </div>
        </section>

        {/* Feature rows */}
        <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 sm:pb-20">
          <h2 className="font-display text-[24px] font-semibold tracking-tight text-[var(--pub-ink)] sm:text-[28px]">
            One workspace, from first message to signed-off order
          </h2>
          <ol className="mt-6">
            {FEATURES.map((f, i) => {
              const Icon = f.icon;
              return (
                <li
                  key={f.title}
                  className={`grid gap-2 border-t border-[var(--pub-line)] py-6 sm:grid-cols-[48px_240px_1fr] sm:gap-6 ${
                    i === FEATURES.length - 1 ? "border-b" : ""
                  }`}
                >
                  <Icon size={22} aria-hidden="true" className="text-[var(--pub-accent)]" />
                  <h3 className="text-[17px] font-semibold text-[var(--pub-ink)]">{f.title}</h3>
                  <p className="max-w-xl text-[15px] leading-relaxed text-[var(--pub-ink-2)]">{f.body}</p>
                </li>
              );
            })}
          </ol>
        </section>
      </main>

      <footer className="border-t border-[var(--pub-line)]">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-6 text-[11px] leading-5 text-[var(--pub-ink-3)] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span>Telegram CRM · Next.js, NestJS, Postgres</span>
          <span>
            Built by{" "}
            <a
              href="https://djaouad.is-a.dev"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--pub-ink-2)] underline decoration-[var(--pub-line-strong)] underline-offset-2 hover:text-[var(--pub-ink)]"
            >
              Djaouad Frih
            </a>{" "}
            · djaouad.is-a.dev
          </span>
        </div>
      </footer>
    </div>
  );
}
