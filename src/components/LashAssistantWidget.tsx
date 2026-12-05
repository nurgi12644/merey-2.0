import { MessageCircle, Send, Sparkles, X } from 'lucide-react';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { getApiFailureMessage, parseJsonSafe } from '../lib/http';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
}

interface LashAssistantWidgetProps {
  onBookClick: () => void;
}

const STARTER_QUESTIONS = [
  'Кірпік өсірген соң 24 сағатта не істеуге болмайды?',
  'Классика, 2D және 3D айырмашылығы қандай?',
  'L, M және CC иілімдері кімдерге жарасады?',
  'Снятие (кірпікті шешу) қанша тұрады?',
];

export function LashAssistantWidget({ onBookClick }: LashAssistantWidgetProps) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'model',
      text: 'Сәлеметсіз бе! Мен Merey Beauty Studia-ның кірпік бойынша кеңесшісімін. Кірпік түрлері, иілімдер, күтім немесе бағалар туралы сұрақ қойыңыз.',
    },
  ]);

  const listEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open) {
      listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, loading, open]);

  async function sendQuestion(rawText: string) {
    const trimmed = rawText.trim();
    if (!trimmed || loading) return;

    setErrorMsg('');
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const historyPayload = messages
      .filter((m) => m.id !== 'welcome')
      .slice(-6)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/lash-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: historyPayload,
        }),
      });
      const data = await parseJsonSafe<{ reply?: string; error?: string }>(res);
      if (!res.ok || !data?.reply) {
        setErrorMsg(
          getApiFailureMessage(
            res,
            data,
            'Жауап алу мүмкін болмады. Қайталап көріңіз.',
          ),
        );
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `m-${Date.now()}`,
          role: 'model',
          text: data.reply!,
        },
      ]);
    } catch {
      setErrorMsg('Сервермен байланыс үзілді. Қайталап көріңіз.');
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void sendQuestion(input);
  }

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40">
      {open ? (
        <div
          role="dialog"
          aria-label="Кірпік бойынша кеңесші"
          className="w-[calc(100vw-2rem)] sm:w-[390px] max-h-[78vh] flex flex-col bg-[#FFF9FB] border border-[#DFB3C5] rounded-2xl shadow-xl overflow-hidden"
        >
          {/* Header */}
          <div className="px-4 py-3.5 bg-[#B8336A] text-white flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-sm font-semibold">
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>Кірпік бойынша кеңесші</span>
              </div>
              <div className="text-[11px] text-[#FCE8EE] truncate">
                Тек кірпік өсіру, иілімдер және күтім сұрақтары
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Кеңесші терезесін жабу"
              className="w-8 h-8 rounded-lg inline-flex items-center justify-center hover:bg-white/15 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#FDF2F5]/65">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed whitespace-pre-line ${
                    msg.role === 'user'
                      ? 'bg-[#B8336A] text-white rounded-br-sm'
                      : 'bg-[#FFF9FB] border border-[#EAC5D3] text-[#2B141D] rounded-bl-sm'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}

            {messages.length <= 2 && !loading && (
              <div className="space-y-1.5 pt-1">
                <div className="text-[11px] font-medium text-[#8A4E67]">
                  Жиі қойылатын сұрақтар:
                </div>
                <div className="flex flex-col gap-1.5">
                  {STARTER_QUESTIONS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => void sendQuestion(q)}
                      className="text-left text-xs px-3 py-2 rounded-xl bg-[#FFF9FB] hover:bg-[#FCE8EE] border border-[#EAC5D3] text-[#4B2C38] transition-colors cursor-pointer"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {loading && (
              <div className="flex justify-start">
                <div className="rounded-2xl rounded-bl-sm px-3.5 py-2.5 text-xs bg-[#FFF9FB] border border-[#EAC5D3] text-[#8A4E67]">
                  Жауап дайындалуда...
                </div>
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="px-3 py-2 text-xs text-[#8F2438] bg-[#FCEEEF] border border-[#F0C2CB] rounded-xl"
              >
                {errorMsg}
              </div>
            )}

            <div ref={listEndRef} />
          </div>

          {/* Input + Quick Book Link */}
          <div className="p-3 border-t border-[#F0D5DF] bg-[#FFF9FB] space-y-2">
            <form onSubmit={handleSubmit} className="flex items-center gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Кірпік туралы сұрақ жазыңыз..."
                maxLength={500}
                className="flex-1 px-3.5 py-2.5 text-xs sm:text-sm bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl text-[#2B141D] placeholder:text-[#9D7887] focus:outline-none focus:border-[#B8336A]"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label="Жіберу"
                className="w-10 h-10 rounded-xl bg-[#B8336A] hover:bg-[#9E2155] disabled:opacity-50 text-white inline-flex items-center justify-center transition-colors shrink-0 cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>

            <div className="flex items-center justify-between text-[11px] text-[#8A4E67] px-1">
              <span>Тек кірпік тақырыбы</span>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onBookClick();
                }}
                className="font-semibold text-[#B8336A] hover:underline underline-offset-4 cursor-pointer"
              >
                Жазылу бөліміне өту →
              </button>
            </div>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-3 text-xs sm:text-sm font-semibold text-white bg-[#B8336A] hover:bg-[#9E2155] rounded-2xl shadow-lg border border-[#D45B8C] transition-colors whitespace-nowrap cursor-pointer"
        >
          <MessageCircle className="w-4 h-4 shrink-0" />
          <span>Кірпік кеңесшісі</span>
        </button>
      )}
    </div>
  );
}
