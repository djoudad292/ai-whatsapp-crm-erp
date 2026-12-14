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
    setLog((l) => [...l, { id: `${id}-u`, role: "user", text: body }]);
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
      setLog((l) => [...l, { id: `${id}-a`, role: "assistant", text: reply }]);
      if (speakRepliesRef.current) speak(reply);
    } catch (e: any) {
      setLog((l) => [...l, { id: `${id}-e`, role: "error", text: `Something went wrong: ${e.message} (backend: ${API_BASE})` }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col rounded-2xl border border-border bg-surface shadow-card">
      <div className="flex max-h-[28rem] min-h-[16rem] flex-col gap-2 overflow-y-auto p-4">
        {log.map((m) => (
          <div
            key={m.id}
            className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm leading-relaxed ${
              m.role === "user"
                ? "self-end bg-primary text-white shadow-glow"
                : m.role === "error"
                  ? "self-start border border-danger/40 bg-danger/10 text-fg"
                  : "self-start bg-surface-alt text-fg shadow-card"
            }`}
          >
            {m.text}
          </div>
        ))}
        {busy && <div className="self-start animate-pulse rounded-2xl bg-surface-alt px-3 py-2 text-sm text-fg-muted">…</div>}
      </div>
      {listening && (
        <div className="flex items-center gap-1.5 border-t border-border px-3 pt-2 text-xs text-danger" role="status"><Mic size={13} aria-hidden="true" />Listening… speak your message now</div>
      )}
      <div className="flex gap-2 border-t border-border p-3">
        <input
          ref={inputRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && send()}
          className="min-w-0 flex-1 rounded-xl border border-border bg-bg px-3 py-2 text-sm text-fg outline-none placeholder:text-fg-muted focus:border-primary"
          placeholder="Message as customer…"
        />
        <button
          onClick={toggleListen}
          disabled={!voiceSupported || speaking || busy}
          aria-label={listening ? "Stop listening" : "Talk: speak your message"}
          aria-pressed={listening}
          title={voiceSupported ? "Talk: speak your message" : "Voice input is not supported in this browser"}
          className={`flex shrink-0 items-center rounded-xl border px-3 py-2 disabled:opacity-50 ${listening ? "border-danger bg-danger/10 text-danger" : "border-border text-fg"}`}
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
          className={`flex shrink-0 items-center rounded-xl border px-3 py-2 disabled:opacity-50 ${speakReplies ? "border-primary text-primary" : "border-border text-fg"}`}
        >
          {speakReplies ? <Volume2 size={16} /> : <VolumeX size={16} />}
        </button>
        <button
          onClick={() => send()}
          disabled={busy}
          aria-label="Send message"
          className="flex shrink-0 items-center rounded-xl bg-primary px-3 py-2 text-primary-fg shadow-glow disabled:opacity-50"
        >
          <SendHorizontal size={16} />
        </button>
      </div>
    </div>
  );
}
