"use client";

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent as ReactKeyboardEvent } from "react";
import {
  Bot,
  Check,
  ChevronDown,
  Copy,
  Database,
  Loader2,
  MessageCircle,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserRound,
  X,
} from "lucide-react";

type Message = {
  role: "user" | "assistant";
  content: string;
  sources?: string[];
  generatedAt?: string;
};

const suggestions = [
  { icon: "📦", text: "وضعیت موجودی و کالاهای کم‌موجودی چیست؟" },
  { icon: "📈", text: "آخرین گردش‌های ثبت‌شده موجودی را بگو." },
  { icon: "🧾", text: "درخواست‌های جدید و فوری را خلاصه کن." },
  { icon: "🧭", text: "چطور یک درخواست چندقلمی ثبت کنم؟" },
];

function formatTime(value?: string) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("fa-IR", { dateStyle: "short", timeStyle: "short" }).format(date);
}

export default function FloatingAssistantWidget({
  userId,
  userName,
}: {
  userId: string;
  userName: string;
}) {
  const storageKey = `warehouse-assistant-chat-v1-${userId}`;
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setMessages(
            parsed
              .filter(
                (item): item is Message =>
                  Boolean(item) &&
                  typeof item === "object" &&
                  ((item as Message).role === "user" || (item as Message).role === "assistant") &&
                  typeof (item as Message).content === "string",
              )
              .slice(-60),
          );
        }
      }
    } catch {
      // Conversation history is optional; the widget remains usable without local storage.
    }
    setLoaded(true);
  }, [storageKey]);

  useEffect(() => {
    if (!loaded) return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(messages.slice(-60)));
    } catch {
      // Ignore unavailable or full browser storage.
    }
  }, [messages, loaded, storageKey]);

  useEffect(() => {
    if (isOpen) {
      window.requestAnimationFrame(() => inputRef.current?.focus());
      listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
    }
  }, [isOpen]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") setIsOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen]);

  async function sendMessage(text = input) {
    const content = text.trim();
    if (!content || loading) return;
    if (content.length > 2500) {
      setError("حداکثر طول هر پیام ۲۵۰۰ نویسه است.");
      return;
    }

    setError("");
    setInput("");
    const userMessage: Message = { role: "user", content };
    const nextMessages = [...messages, userMessage].slice(-12);
    setMessages((current) => [...current, userMessage].slice(-60));
    setLoading(true);

    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: nextMessages.map(({ role, content: message }) => ({ role, content: message })),
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "پاسخ دریافت نشد.");
      if (typeof data.reply !== "string" || !data.reply.trim()) {
        throw new Error("پاسخ قابل خواندن از دستیار دریافت نشد.");
      }
      const assistantMessage: Message = {
        role: "assistant",
        content: data.reply,
        sources: Array.isArray(data.sources) ? data.sources.filter((source: unknown): source is string => typeof source === "string") : [],
        generatedAt: typeof data.generatedAt === "string" ? data.generatedAt : undefined,
      };
      setMessages((current) => [...current, assistantMessage].slice(-60));
    } catch (sendError) {
      setError(sendError instanceof Error ? sendError.message : "ارتباط با دستیار برقرار نشد.");
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage();
  }

  function onInputKeyDown(event: ReactKeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void sendMessage();
    }
  }

  async function copyText(content: string, index: number) {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedIndex(index);
      window.setTimeout(() => setCopiedIndex((current) => (current === index ? null : current)), 1500);
    } catch {
      setError("کپی پاسخ توسط مرورگر مسدود شد.");
    }
  }

  function clearConversation() {
    if (loading) return;
    setMessages([]);
    setError("");
    setCopiedIndex(null);
  }

  return (
    <div className="warehouse-assistant-widget" dir="rtl">
      <section
        id="warehouse-assistant-panel"
        className={`warehouse-assistant-panel ${isOpen ? "is-open" : ""}`}
        role="dialog"
        aria-modal="false"
        aria-label="دستیار هوشمند انبار"
        aria-hidden={!isOpen}
      >
        <header className="warehouse-assistant-header">
          <div className="warehouse-assistant-header-top">
            <div className="warehouse-assistant-brand">
              <div className="warehouse-assistant-brand-icon"><Bot size={23} /></div>
              <div className="min-w-0">
                <div className="warehouse-assistant-title">Warehouse AI</div>
                <div className="warehouse-assistant-status"><span /> دستیار هوشمند انبار</div>
              </div>
            </div>
            <div className="warehouse-assistant-header-actions">
              <button
                type="button"
                className="warehouse-assistant-header-button"
                onClick={clearConversation}
                disabled={!messages.length || loading}
                aria-label="پاک‌کردن گفتگو"
                title="پاک‌کردن گفتگو"
              >
                <Trash2 size={16} />
              </button>
              <button
                type="button"
                className="warehouse-assistant-header-button"
                onClick={() => setIsOpen(false)}
                aria-label="بستن دستیار"
                title="بستن"
              >
                <ChevronDown size={19} />
              </button>
            </div>
          </div>
          <div className="warehouse-assistant-welcome">
            <div className="warehouse-assistant-welcome-mark"><Sparkles size={17} /></div>
            <div>
              <strong>سلام {userName}، خوش آمدی!</strong>
              <p>درباره اطلاعات ثبت‌شده در سامانه از من بپرس.</p>
            </div>
          </div>
          <div className="warehouse-assistant-scope"><ShieldCheck size={13} /> فقط اطلاعات مجاز سامانه · بدون اجرای عملیات</div>
        </header>

        <div ref={listRef} className="warehouse-assistant-messages" aria-live="polite" aria-relevant="additions text">
          {!messages.length && (
            <div className="warehouse-assistant-empty">
              <div className="warehouse-assistant-empty-icon"><Database size={25} /></div>
              <strong>چه چیزی را می‌خواهی بررسی کنیم؟</strong>
              <p>پاسخ‌ها بر اساس اطلاعات ثبت‌شده در انبار و سطح دسترسی حساب تو آماده می‌شوند.</p>
              <div className="warehouse-assistant-suggestions">
                {suggestions.map((item) => (
                  <button key={item.text} type="button" onClick={() => void sendMessage(item.text)} disabled={loading}>
                    <span>{item.icon}</span>{item.text}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((message, index) => (
            <article key={`${index}-${message.role}`} className={`warehouse-assistant-message ${message.role === "user" ? "is-user" : "is-assistant"}`}>
              <div className="warehouse-assistant-message-avatar">
                {message.role === "assistant" ? <Bot size={17} /> : <UserRound size={16} />}
              </div>
              <div className="warehouse-assistant-message-body">
                <div className="warehouse-assistant-bubble">{message.content}</div>
                {message.role === "assistant" && (
                  <div className="warehouse-assistant-message-meta">
                    {message.sources?.map((source) => (
                      <span key={source}><Database size={10} />{source}</span>
                    ))}
                    {message.generatedAt && <time>{formatTime(message.generatedAt)}</time>}
                    <button type="button" onClick={() => void copyText(message.content, index)}>
                      {copiedIndex === index ? <Check size={11} /> : <Copy size={11} />}
                      {copiedIndex === index ? "کپی شد" : "کپی"}
                    </button>
                  </div>
                )}
              </div>
            </article>
          ))}

          {loading && (
            <div className="warehouse-assistant-loading">
              <div className="warehouse-assistant-message-avatar"><Bot size={17} /></div>
              <div><Loader2 size={15} className="animate-spin" /> در حال بررسی اطلاعات مجاز سامانه...</div>
            </div>
          )}
        </div>

        <div className="warehouse-assistant-composer-wrap">
          {error && <div role="alert" className="warehouse-assistant-error">{error}</div>}
          <form className="warehouse-assistant-composer" onSubmit={onSubmit}>
            <textarea
              ref={inputRef}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={onInputKeyDown}
              rows={1}
              maxLength={2500}
              placeholder="پیام خود را بنویسید..."
              aria-label="متن سؤال از دستیار"
            />
            <button type="submit" disabled={loading || !input.trim()} aria-label="ارسال پیام" title="ارسال پیام">
              {loading ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
            </button>
          </form>
          <div className="warehouse-assistant-composer-hint">
            <span>Enter برای ارسال · Shift + Enter برای خط جدید</span>
            <span>فقط خواندنی</span>
          </div>
        </div>
      </section>

      <button
        type="button"
        className={`warehouse-assistant-launcher ${isOpen ? "is-open" : ""}`}
        onClick={() => setIsOpen((open) => !open)}
        aria-label={isOpen ? "بستن دستیار هوشمند" : "باز کردن دستیار هوشمند"}
        aria-expanded={isOpen}
        aria-controls="warehouse-assistant-panel"
        title="دستیار هوشمند انبار"
      >
        {isOpen ? <X size={25} /> : <MessageCircle size={25} />}
        {!isOpen && <span className="warehouse-assistant-launcher-pulse" />}
      </button>
      {!isOpen && <span className="warehouse-assistant-launcher-label">دستیار هوشمند</span>}
    </div>
  );
}
