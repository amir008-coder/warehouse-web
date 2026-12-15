"use client";

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Bot, Send, Sparkles, Trash2, Loader2, Database, ShieldCheck, UserRound, Copy } from "lucide-react";

type Message = { role: "user" | "assistant"; content: string; sources?: string[]; generatedAt?: string };
const suggestions = [
  { icon: "📦", text: "وضعیت موجودی و کالاهای کم‌موجودی را توضیح بده." },
  { icon: "📈", text: "آخرین گردش‌های موجودی چه بوده‌اند؟" },
  { icon: "🧾", text: "درخواست‌های فوری و جدید را خلاصه کن." },
  { icon: "🧭", text: "چطور یک درخواست چندقلمی ثبت کنم؟" },
];

function formatTime(value?: string) {
  if (!value) return "";
  return new Intl.DateTimeFormat("fa-IR", { dateStyle: "short", timeStyle: "short" }).format(new Date(value));
}

export default function AssistantChat({ userId, userName }: { userId: string; userName: string }) {
  const storageKey = `warehouse-assistant-chat-v1-${userId}`;
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setMessages(parsed.filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string").slice(-60));
      }
    } catch { /* local history is optional */ }
    setLoaded(true);
  }, [storageKey]);

  useEffect(() => {
    if (!loaded) return;
    try { window.localStorage.setItem(storageKey, JSON.stringify(messages.slice(-60))); } catch { /* storage quota/private mode */ }
  }, [messages, loaded, storageKey]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  async function sendMessage(text = input) {
    const content = text.trim();
    if (!content || loading) return;
    if (content.length > 2500) { setError("حداکثر طول هر پیام ۲۵۰۰ نویسه است."); return; }
    setError("");
    setInput("");
    const userMessage: Message = { role: "user", content };
    const nextMessages: Message[] = [...messages, userMessage].slice(-12);
    setMessages((current) => [...current, userMessage].slice(-60));
    setLoading(true);
    try {
      const response = await fetch("/api/assistant", {
        method: "POST", cache: "no-store", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: nextMessages.map(({ role, content: message }) => ({ role, content: message })) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "پاسخ دریافت نشد.");
      setMessages((current) => [...current, { role: "assistant", content: data.reply, sources: data.sources || [], generatedAt: data.generatedAt }]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "ارتباط با دستیار برقرار نشد.");
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage();
  }
  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void sendMessage(); }
  }
  async function copyText(content: string) {
    try { await navigator.clipboard.writeText(content); } catch { setError("کپی پاسخ توسط مرورگر مسدود شد."); }
  }

  return (
    <div className="space-y-4 max-w-5xl mx-auto">
      <header className="page-heading flex-wrap justify-between">
        <div className="flex items-center gap-3">
          <div className="page-heading-icon !rounded-2xl"><Bot/></div>
          <div><h1>دستیار هوشمند انبار</h1><p>پرسش درباره موجودی، درخواست‌ها و راهنمای سامانه بر اساس دسترسی حساب شما</p></div>
        </div>
        <button type="button" className="btn-secondary" onClick={() => { setMessages([]); setError(""); }} disabled={!messages.length || loading}><Trash2 size={15}/> پاک‌کردن گفتگو</button>
      </header>

      <section className="surface-card overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b" style={{borderColor:"var(--line)",background:"var(--surface-muted)"}}>
          <div className="flex items-center gap-3">
            <div className="grid place-items-center w-10 h-10 rounded-xl text-white" style={{background:"linear-gradient(135deg,#17314b,#188b7d)"}}><Bot size={22}/></div>
            <div><div className="font-bold" style={{color:"var(--ink)"}}>Warehouse AI</div><div className="text-xs" style={{color:"var(--muted)"}}>دستیار خواندنی · بدون اجازه اجرای عملیات</div></div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold" style={{background:"var(--brand-soft)",color:"var(--brand)"}}><ShieldCheck size={13}/> دسترسی کنترل‌شده</span>
        </div>

        <div ref={listRef} className="p-4 sm:p-6 space-y-5 min-h-[420px] max-h-[62vh] overflow-y-auto" aria-live="polite">
          {!messages.length && (
            <div className="max-w-2xl mx-auto py-8 text-center space-y-4">
              <div className="mx-auto grid place-items-center w-16 h-16 rounded-3xl" style={{background:"var(--brand-soft)",color:"var(--brand)"}}><Sparkles size={30}/></div>
              <div><h2 className="text-xl font-extrabold" style={{color:"var(--ink)"}}>سلام {userName}، چه چیزی می‌خواهی بررسی کنیم؟</h2><p className="text-sm mt-2 leading-7" style={{color:"var(--muted)"}}>سؤال خود را به زبان طبیعی بنویس. پاسخ‌های مربوط به سامانه از داده‌هایی ساخته می‌شوند که مجوز مشاهده آن‌ها را داری.</p></div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-right">{suggestions.map((item) => <button key={item.text} type="button" onClick={() => void sendMessage(item.text)} className="rounded-xl p-3 text-sm text-right transition hover:-translate-y-0.5" style={{background:"var(--surface-muted)",border:"1px solid var(--line)",color:"var(--ink)"}}><span className="ml-2">{item.icon}</span>{item.text}</button>)}</div>
            </div>
          )}
          {messages.map((message, index) => (
            <div key={`${index}-${message.role}`} className={`flex gap-3 ${message.role === "user" ? "flex-row-reverse" : ""}`}>
              <div className="shrink-0 grid place-items-center w-9 h-9 rounded-xl" style={message.role === "assistant" ? {background:"var(--brand-soft)",color:"var(--brand)"} : {background:"var(--surface-muted)",color:"var(--ink)"}}>{message.role === "assistant" ? <Bot size={18}/> : <UserRound size={18}/>}</div>
              <div className={`max-w-[88%] sm:max-w-[82%] space-y-2 ${message.role === "user" ? "items-end" : "items-start"}`}>
                <div className="rounded-2xl px-4 py-3 text-sm leading-8 whitespace-pre-wrap break-words" style={message.role === "assistant" ? {background:"var(--surface-muted)",border:"1px solid var(--line)",color:"var(--ink)"} : {background:"var(--brand)",color:"white"}}>{message.content}</div>
                {message.role === "assistant" && <div className="flex flex-wrap items-center gap-2 px-1 text-[10px]" style={{color:"var(--muted)"}}>
                  {message.sources?.map((source) => <span key={source} className="inline-flex items-center gap-1 rounded-full px-2 py-1" style={{background:"var(--surface-muted)"}}><Database size={11}/>{source}</span>)}
                  {message.generatedAt && <span>{formatTime(message.generatedAt)}</span>}
                  <button type="button" onClick={()=>void copyText(message.content)} className="inline-flex items-center gap-1 hover:underline"><Copy size={11}/> کپی</button>
                </div>}
              </div>
            </div>
          ))}
          {loading && <div className="flex items-center gap-3 text-sm p-3" style={{color:"var(--muted)"}}><div className="grid place-items-center w-9 h-9 rounded-xl" style={{background:"var(--brand-soft)",color:"var(--brand)"}}><Bot size={18}/></div><Loader2 className="animate-spin" size={16}/> در حال بررسی داده‌های مجاز و آماده‌سازی پاسخ...</div>}
        </div>

        <div className="border-t p-4 sm:p-5 space-y-2" style={{borderColor:"var(--line)"}}>
          {error && <div role="alert" className="rounded-lg p-3 text-sm text-rose-700 bg-rose-50 border border-rose-200">{error}</div>}
          <form onSubmit={onSubmit} className="flex items-end gap-2 rounded-2xl p-2" style={{border:"1px solid var(--line)",background:"var(--surface-muted)"}}>
            <textarea ref={inputRef} value={input} onChange={(e)=>setInput(e.target.value)} onKeyDown={onKeyDown} rows={1} maxLength={2500} placeholder="مثلاً: کدام کالاها به حداقل موجودی رسیده‌اند؟" className="min-h-11 max-h-36 flex-1 resize-y bg-transparent outline-none text-sm leading-7 px-2 py-1" style={{color:"var(--ink)"}} aria-label="متن سؤال"/>
            <button type="submit" disabled={loading || !input.trim()} className="grid place-items-center w-11 h-11 rounded-xl text-white disabled:opacity-40" style={{background:"var(--brand)"}} aria-label="ارسال سؤال">{loading?<Loader2 size={18} className="animate-spin"/>:<Send size={18}/>}</button>
          </form>
          <div className="flex flex-wrap justify-between gap-2 text-[10px]" style={{color:"var(--muted)"}}><span>Enter برای ارسال · Shift + Enter برای خط جدید</span><span>سقف ۲۰ پرسش در ۵ دقیقه · گفتگو در این مرورگر ذخیره می‌شود.</span></div>
        </div>
      </section>
      <div className="rounded-xl p-3 text-xs leading-6 flex items-start gap-2" style={{background:"var(--surface-muted)",color:"var(--muted)",border:"1px dashed var(--line)"}}><ShieldCheck size={15} className="shrink-0 mt-0.5"/><span>اعداد و گزارش‌ها از داده‌هایی که مجوز مشاهده آن‌ها را دارید تهیه می‌شوند؛ بااین‌حال پاسخ متنی مدل را قبل از تصمیم عملیاتی مهم با گزارش اصلی تطبیق دهید. دستیار در این نسخه فقط خواندنی است. متن سؤال و خلاصه داده‌های مجاز مرتبط برای پاسخ به سرویس OpenAI ارسال می‌شود. طبق سیاست پیش‌فرض API، محتوای درخواست ممکن است برای پایش سوءاستفاده تا ۳۰ روز نگهداری شود؛ مگر اینکه پروژه واجد شرایط کنترل‌های نگهداری محدودتر باشد. اطلاعات محرمانه، رمزها، شماره تماس یا داده‌های غیرضروری را در گفتگو وارد نکنید.</span></div>
    </div>
  );
}
