"use client";

import { useState } from "react";
import Link from "next/link";
import { DemoChat } from "@/components/demo-chat";

const tryThese = [
  "I want 2x Product A",
  "What is the stock for Product B?",
  "I need a refund for order #1234",
];

export default function TryPage() {
  const [starter, setStarter] = useState("");
  return (
    <div className="pub min-h-screen">
      <header className="sticky top-0 z-40 border-b border-[var(--pub-line)] bg-[var(--pub-bg)]">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex shrink-0 items-baseline gap-2.5">
            <img src="/logo.png" alt="" className="h-8 w-8 rounded-lg" />
            <span className="whitespace-nowrap text-[15px] font-semibold tracking-tight text-[var(--pub-ink)]">
              Telegram CRM
            </span>
            <span className="hidden whitespace-nowrap text-[11px] text-[var(--pub-ink-3)] sm:inline">
              AI · CRM · ERP
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
            <Link
              href="/"
              className="whitespace-nowrap px-2 py-2 text-[13px] text-[var(--pub-ink-2)] hover:text-[var(--pub-ink)]"
            >
              Home
            </Link>
            <Link
              href="/try"
              aria-current="page"
              className="whitespace-nowrap rounded-md bg-[var(--pub-accent)] px-3 py-2 text-[13px] font-medium text-white"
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

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,44rem)] lg:gap-14">
          <div className="lg:pr-2">
            <p className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--pub-ink-2)]">
              <span className="h-px w-8 bg-[var(--pub-accent)]" aria-hidden="true" />
              Live demo · no account needed
            </p>
            <h1 className="mt-3 font-display text-[28px] font-semibold leading-[1.15] tracking-tight text-[var(--pub-ink)] sm:text-[40px]">
              Talk to the agent. No signup, no card.
            </h1>
            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-[var(--pub-ink-2)]">
              This is the live CRM agent — the same workflow runs on Telegram
              at @DjaouadcrmBot. It checks stock, creates real orders, captures
              leads and hands the conversation to a person when it needs
              judgement. Try it here in the browser, then message the bot.
            </p>

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <Link
                href="#chat"
                className="inline-flex items-center justify-center rounded-md bg-[var(--pub-accent)] px-4 py-2.5 text-[14px] font-medium text-white hover:bg-[var(--pub-accent-dark)]"
              >
                Try it now — no signup
              </Link>
              <Link
                href="/"
                className="inline-flex items-center justify-center rounded-md border border-[var(--pub-line-strong)] px-4 py-2.5 text-[14px] font-medium text-[var(--pub-ink)] hover:bg-[var(--pub-panel)]"
              >
                Back to the overview
              </Link>
              <a
                href="https://t.me/DjaouadcrmBot"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center rounded-md border border-[var(--pub-line-strong)] px-4 py-2.5 text-[14px] font-medium text-[var(--pub-ink)] hover:bg-[var(--pub-panel)]"
              >
                Open @DjaouadcrmBot
              </a>
            </div>

            <h2 className="mt-9 text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--pub-ink-3)]">
              Worth trying
            </h2>
            <ol className="mt-3">
              {tryThese.map((t, i) => (
                <li key={t} className={i === tryThese.length - 1 ? "border-b border-[var(--pub-line)]" : ""}>
                  <button
                    type="button"
                    onClick={() => {
                      setStarter(t);
                      document
                        .getElementById("chat")
                        ?.scrollIntoView({ behavior: "smooth" });
                    }}
                    className="group flex w-full cursor-pointer items-baseline gap-4 border-t border-[var(--pub-line)] py-3 text-left"
                  >
                    <span className="font-display text-[16px] font-semibold leading-none text-[var(--pub-accent)]">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="flex-1 text-[14.5px] text-[var(--pub-ink)] group-hover:underline group-hover:decoration-[var(--pub-accent)] group-hover:underline-offset-4">
                      &ldquo;{t}&rdquo;
                    </span>
                    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true" className="shrink-0 self-center text-[var(--pub-ink-3)] group-hover:text-[var(--pub-accent-dark)]">
                      <path d="M3 8h9.5M9 3.5 13.5 8 9 12.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                </li>
              ))}
            </ol>
          </div>

          <div id="chat" className="scroll-mt-20 lg:pt-4">
            <DemoChat starter={starter} />
            <p className="mt-2.5 text-[11.5px] leading-relaxed text-[var(--pub-ink-3)]">
              Live demo — replies come from the same agent behind @DjaouadcrmBot on
              Telegram.
            </p>
          </div>
        </div>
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