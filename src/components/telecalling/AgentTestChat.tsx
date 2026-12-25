import { Bot, Loader2, RotateCcw, Send, User } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { SelectField } from "@/components/common/Fields";
import { DemoTag } from "@/components/common/Misc";
import { EmptyState } from "@/components/common/States";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";
import { errorMessage } from "@/services/api";
import { agentService } from "@/services/agentService";
import type { LeadSource } from "@/types/lead";

const SOURCES: { value: LeadSource; label: string }[] = [
  { value: "website", label: "website" },
  { value: "phone", label: "phone" },
  { value: "whatsapp", label: "whatsapp" },
  { value: "referral", label: "referral" },
  { value: "social_media", label: "social_media" },
  { value: "unknown", label: "unknown" },
];

interface Message {
  id: number;
  role: "user" | "agent" | "error";
  text: string;
  simulated?: boolean;
}

function newSessionId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `session-${Date.now()}`;
}

/** Test panel for the existing POST /agent/chat endpoint. Replies come from the backend. */
export function AgentTestChat() {
  const { mode } = useAuth();
  const [sessionId, setSessionId] = useState("");
  const [leadSource, setLeadSource] = useState<LeadSource>("website");
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(false);
  const [raw, setRaw] = useState<unknown>(null);
  const end = useRef<HTMLDivElement>(null);
  const seq = useRef(0);

  useEffect(() => setSessionId(newSessionId()), []);
  useEffect(() => end.current?.scrollIntoView({ block: "nearest" }), [messages, pending]);

  const reset = () => {
    setSessionId(newSessionId());
    setMessages([]);
    setRaw(null);
  };

  const send = async () => {
    const message = draft.trim().slice(0, 2000);
    if (!message || pending) return;
    setDraft("");
    setMessages((m) => [...m, { id: ++seq.current, role: "user", text: message }]);
    setPending(true);
    try {
      const result = await agentService.chat({ message, sessionId, leadSource });
      setRaw(result.raw);
      if (result.sessionId && result.sessionId !== sessionId) setSessionId(result.sessionId);
      setMessages((m) => [
        ...m,
        {
          id: ++seq.current,
          role: "agent",
          text: result.reply ?? "The backend responded, but no reply text was found. See the raw response below.",
          simulated: result.simulated,
        },
      ]);
    } catch (error) {
      setMessages((m) => [...m, { id: ++seq.current, role: "error", text: errorMessage(error) }]);
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-muted-foreground">Session ID</p>
          <p className="truncate font-mono text-xs">{sessionId || "…"}</p>
        </div>
        <div>
          <p className="mb-1 text-xs font-medium text-muted-foreground">leadSource</p>
          <SelectField aria-label="Lead source" className="h-8 w-40" value={leadSource} onChange={setLeadSource} options={SOURCES} />
        </div>
        <Button variant="outline" size="sm" onClick={reset}><RotateCcw /> New session</Button>
      </div>

      <div className="h-80 overflow-y-auto rounded-lg border bg-muted/30 p-3" aria-live="polite">
        {messages.length === 0 ? (
          <EmptyState icon={Bot} title="Test your AI agent" description={mode === "demo" ? "Demo mode does not call a model. Switch to API mode to talk to your backend agent." : "Messages are sent to POST /agent/chat on your backend."} className="h-full py-0" />
        ) : (
          <ul className="space-y-3">
            {messages.map((m) => (
              <li key={m.id} className={cn("flex gap-2", m.role === "user" && "flex-row-reverse")}>
                <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-full", m.role === "user" ? "bg-primary-soft text-primary" : m.role === "error" ? "bg-danger-soft text-danger" : "bg-ai-soft text-ai")}>
                  {m.role === "user" ? <User className="size-3.5" aria-hidden /> : <Bot className="size-3.5" aria-hidden />}
                </span>
                <div className={cn("max-w-[85%] rounded-xl px-3 py-2 text-sm", m.role === "user" ? "bg-primary text-primary-foreground" : m.role === "error" ? "border border-danger/20 bg-danger-soft text-danger" : "border bg-card")}>
                  {m.simulated && <DemoTag className="mb-1.5">Placeholder, not an AI response</DemoTag>}
                  <p className="whitespace-pre-wrap">{m.text}</p>
                </div>
              </li>
            ))}
            {pending && <li className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" aria-hidden /> Waiting for the agent…</li>}
          </ul>
        )}
        <div ref={end} />
      </div>

      <form onSubmit={(e) => { e.preventDefault(); void send(); }} className="flex gap-2">
        <Input aria-label="Message to the AI agent" placeholder="Type a customer message…" value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={2000} />
        <Button type="submit" disabled={pending || !draft.trim()}><Send /> Send</Button>
      </form>

      {raw !== null && (
        <details className="rounded-lg border bg-card text-xs">
          <summary className="cursor-pointer px-3 py-2 font-medium">Raw response</summary>
          <pre className="max-h-48 overflow-auto border-t p-3 font-mono">{JSON.stringify(raw, null, 2)}</pre>
        </details>
      )}
    </div>
  );
}
