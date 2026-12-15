"use client";

import { useEffect, useRef, useState } from "react";
import { apiFetch, API_BASE } from "@/lib/api";
import { Mic, MicOff, SendHorizontal, Volume2, VolumeX } from "lucide-react";

function uuid() {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

// Per-visitor demo number (sessionStorage): every visitor gets their own
// conversation thread instead of sharing one accumulating thread.
function demoPhone() {
  const KEY = "crm-demo-phone";
  let phone = sessionStorage.getItem(KEY);
  if (!phone) {
    phone = `+213555${String(Math.floor(100000 + Math.random() * 900000))}`;
    sessionStorage.setItem(KEY, phone);
  }
  return phone;
}

interface Bubble {
  id: string;
  role: "user" | "assistant" | "error";
  text: string;
  // Display-only chat timestamp (local time, set when the bubble is sent).
  time?: string;
}

function nowTime() {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

/* Double read ticks shown on outgoing (customer) bubbles. */
function ReadTicks() {
  return (
    <svg width="17" height="11" viewBox="0 0 18 12" fill="none" aria-hidden="true" className="shrink-0">
      <path d="M1.5 6.5 4.5 9.5 10 3.5" stroke="#229ed9" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M7.5 6.5 10.5 9.5 16 3.5" stroke="#229ed9" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function DemoChat({ starter }: { starter: string }) {
  const [text, setText] = useState(starter);
  const inputRef = useRef<HTMLInputElement>(null);
  const [log, setLog] = useState<Bubble[]>([
    { id: "welcome", role: "assistant", text: "Hi! I'm the shop assistant. Ask about stock or order something — try “I want 2x Product A”." },
  ]);
  const [busy, setBusy] = useState(false);
  // Voice mode (same model as the Receptionist demo's Talk): mic dictates
  // the customer message and sends it; optionally replies are read aloud.
  const [voiceSupported, setVoiceSupported] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [speakReplies, setSpeakReplies] = useState(false);
  const recognitionRef = useRef<any>(null);
  const speakRepliesRef = useRef(false);

  useEffect(() => {
    const w = window as any;
    setVoiceSupported(Boolean(w.SpeechRecognition || w.webkitSpeechRecognition));
    setSpeechSupported("speechSynthesis" in window);
    return () => {
      try { recognitionRef.current?.stop(); } catch {}
      try { window.speechSynthesis?.cancel(); } catch {}
    };
  }, []);

  function speak(text: string) {
    if (!("speechSynthesis" in window)) return;
    try { recognitionRef.current?.stop(); } catch {}
    setListening(false);
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 1;
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(u);
  }

  function toggleListen() {
    if (listening) {
      try { recognitionRef.current?.stop(); } catch {}
      return;
    }
    const w = window as any;
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR || speaking || busy) return;
    const rec = new SR();
    rec.lang = "en-US";
    rec.interimResults = false;
    rec.continuous = false;
    rec.onresult = (event: any) => {
      const transcript = event?.results?.[0]?.[0]?.transcript ?? "";
      if (transcript.trim()) void send(transcript);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    try {
      rec.start();
      setListening(true);
    } catch {
      setListening(false);
    }
  }

  // A suggestion chip was clicked: load it into the input and focus it so
  // the customer can review/edit before sending. (useState(starter) alone
  // only captures the first value; later chips would be ignored.)
  useEffect(() => {
    if (!starter) return;
    setText(starter);
    inputRef.current?.focus();
  }, [starter]);

  async function send(override?: string) {
    const body = (override ?? text).trim();
    if (!body || busy) return;
    setBusy(true);
    const id = uuid();
    setLog((l) => [...l, { id: `${id}-u`, role: "user", text: body, time: nowTime() }]);
    setText("");
    try {
      const created: any = await apiFetch("/webhooks/whatsapp", {
        method: "POST",
        body: JSON.stringify({
          id, timestamp: new Date().toISOString(),
          from: demoPhone(), to: "demo", text: body, status: "delivered",
        }),
      });
      await apiFetch(`/api/orders/webhooks/${created.webhookEventId}/process`, { method: "POST" });
      // Read back the assistant's actual reply from the thread.
      const msgs: any[] = await apiFetch(`/api/conversations/${created.conversationId}/messages`);
      const replies = msgs.filter((m) => m.direction === "outbound").map((m) => m.body);
      const reply = replies[replies.length - 1] ?? "Done — but I couldn't find a reply in the thread.";
      setLog((l) => [...l, { id: `${id}-a`, role: "assistant", text: reply, time: nowTime() }]);
      if (speakRepliesRef.current) speak(reply);
    } catch (e: any) {
      setLog((l) => [...l, { id: `${id}-e`, role: "error", text: `Something went wrong: ${e.message} (backend: ${API_BASE})` }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col overflow-hidden rounded-[18px] border border-[var(--pub-line-strong)] bg-white">
      {/* Telegram window chrome */}
      <div className="flex items-center gap-3 border-b border-[var(--pub-line)] bg-white px-4 py-3">
        <img src="/logo.png" alt="" className="h-9 w-9 shrink-0 rounded-full object-cover" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14px] font-semibold leading-tight text-[var(--pub-ink)]">Djaouad CRM</p>
          <p className="text-[12px] leading-tight text-[var(--pub-ink-3)]" aria-live="polite">
            {busy ? "typing…" : "bot"}
          </p>
        </div>
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0 text-[var(--pub-ink-3)]">
          <path d="M5 4h4l2 5-2.5 1.5a12 12 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
        </svg>
        <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="shrink-0 text-[var(--pub-ink-3)]">
          <circle cx="12" cy="5" r="1.8" />
          <circle cx="12" cy="12" r="1.8" />
          <circle cx="12" cy="19" r="1.8" />
        </svg>
      </div>

      {/* Wallpaper + bubbles */}
      <div className="tg-wallpaper flex max-h-[28rem] min-h-[16rem] flex-col gap-2 overflow-y-auto p-4">
        {log.map((m) => (
          <div
            key={m.id}
            className={`max-w-[85%] rounded-[14px] px-3 py-2 text-sm leading-relaxed ${
              m.role === "user"
                ? "self-end rounded-br-[4px] bg-[#effdde] text-[#17301f]"
                : m.role === "error"
                  ? "self-start rounded-bl-[4px] border border-red-300 bg-red-50 text-red-900"
                  : "self-start rounded-bl-[4px] bg-white text-[var(--pub-ink)]"
            }`}
          >
            <span className="whitespace-pre-wrap">{m.text}</span>
            {m.time && m.role !== "error" && (
              <span className="mt-1 flex items-center justify-end gap-1 text-[10.5px] leading-none text-[var(--pub-ink-3)]">
                {m.time}
                {m.role === "user" && <ReadTicks />}
              </span>
            )}
          </div>
        ))}
        {busy && (
          <div className="self-start animate-pulse rounded-[14px] rounded-bl-[4px] bg-white px-3 py-2 text-sm text-[var(--pub-ink-3)]" aria-label="Agent is typing">
            …
          </div>
        )}
      </div>

      {listening && (
        <div className="flex items-center gap-1.5 border-t border-[var(--pub-line)] bg-white px-4 py-2 text-xs text-red-700" role="status"><Mic size={13} aria-hidden="true" />Listening… speak your message now</div>
      )}

      {/* Input pill bar */}
      <div className="flex items-center gap-2 border-t border-[var(--pub-line)] bg-white p-3">
        <input
          ref={inputRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && send()}
          className="min-w-0 flex-1 rounded-full border border-[var(--pub-line)] bg-[var(--pub-bg)] px-4 py-2.5 text-sm text-[var(--pub-ink)] outline-none placeholder:text-[var(--pub-ink-3)] focus:border-[var(--pub-accent)]"
          placeholder="Message as customer…"
        />
        <button
          onClick={toggleListen}
          disabled={!voiceSupported || speaking || busy}
          aria-label={listening ? "Stop listening" : "Talk: speak your message"}
          aria-pressed={listening}
          title={voiceSupported ? "Talk: speak your message" : "Voice input is not supported in this browser"}
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border disabled:opacity-50 ${listening ? "border-red-300 bg-red-50 text-red-700" : "border-[var(--pub-line)] text-[var(--pub-ink-2)] hover:border-[var(--pub-line-strong)] hover:text-[var(--pub-ink)]"}`}
        >
          {listening ? <MicOff size={16} /> : <Mic size={16} />}
        </button>
        <button
          onClick={() => {
            const next = !speakReplies;
            setSpeakReplies(next);
            speakRepliesRef.current = next;
            if (!next) { try { window.speechSynthesis?.cancel(); } catch {} setSpeaking(false); }
          }}
          disabled={!speechSupported}
          aria-label="Read replies aloud"
          aria-pressed={speakReplies}
          title={speechSupported ? "Read replies aloud" : "Speech output is not supported in this browser"}
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border disabled:opacity-50 ${speakReplies ? "border-[var(--pub-accent)] bg-[var(--pub-bg)] text-[var(--pub-accent-dark)]" : "border-[var(--pub-line)] text-[var(--pub-ink-2)] hover:border-[var(--pub-line-strong)] hover:text-[var(--pub-ink)]"}`}
        >
          {speakReplies ? <Volume2 size={16} /> : <VolumeX size={16} />}
        </button>
        <button
          onClick={() => send()}
          disabled={busy}
          aria-label="Send message"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--pub-accent)] text-white hover:bg-[var(--pub-accent-dark)] disabled:opacity-50"
        >
          <SendHorizontal size={16} />
        </button>
      </div>
    </div>
  );
}
