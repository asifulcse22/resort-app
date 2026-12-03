import { useState, useRef, useEffect } from "react";
import {
  Sparkles,
  Send,
  Bot,
  User as UserIcon,
  Copy,
  Check,
  RefreshCw,
  BedDouble,
  DollarSign,
  Compass,
  FileText,
  UtensilsCrossed,
} from "lucide-react";
import { askGemini } from "../../services/ai";

interface Message {
  role: "user" | "assistant";
  content: string;
  time: string;
}

const QUICK_PROMPTS = [
  {
    icon: DollarSign,
    label: "Financial & Revenue Health",
    prompt: "Analyze our resort's financial performance today and recommend 3 ways to boost operating margin.",
  },
  {
    icon: BedDouble,
    label: "Room Occupancy Advice",
    prompt: "How is our room occupancy rate right now, and what dynamic pricing strategy should we apply for upcoming weekend bookings?",
  },
  {
    icon: Compass,
    label: "Sundarbans Tour Itinerary",
    prompt: "Draft an attractive 2-Day signature Sundarbans eco-safari itinerary for our resort guests covering Karamjal and Harbaria.",
  },
  {
    icon: FileText,
    label: "VIP Welcome Message",
    prompt: "Generate a personalized WhatsApp welcome letter for a family checking into our Deluxe Cottage with details on breakfast and boat safari.",
  },
  {
    icon: UtensilsCrossed,
    label: "Restaurant POS Specials",
    prompt: "Suggest a coastal seafood dinner special promotion featuring fresh Bhetki, Hilsa, and Crab to increase dining revenue.",
  },
];

export default function GeminiAIPage() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: `### 🌿 Welcome to Resort360 Gemini AI Intelligence!
I am your smart assistant, trained with live resort analytics and luxury hospitality expertise in the Sundarbans.

I have real-time access to your room availability, guest bookings, restaurant POS records, and financial ledger. 

Ask me anything or choose one of the quick advisory prompts below!`,
      time: new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }),
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  async function handleSend(textToSend?: string) {
    const promptText = (textToSend || input).trim();
    if (!promptText || loading) return;

    const userMsg: Message = {
      role: "user",
      content: promptText,
      time: new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await askGemini(promptText);
      const aiMsg: Message = {
        role: "assistant",
        content: res.response,
        time: new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }),
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch (err) {
      const errorMsg: Message = {
        role: "assistant",
        content: "I encountered an issue connecting to the AI brain. Please verify that your server is running.",
        time: new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  }

  function copyToClipboard(text: string, index: number) {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  }

  return (
    <div className="flex h-[calc(100dvh-76px)] sm:h-[calc(100dvh-84px)] min-h-[480px] flex-col p-3.5 sm:p-6 md:p-8 max-w-full min-w-0">
      {/* Header */}
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-[#174D35] to-[#236B45] text-white shadow-xs">
            <Sparkles size={20} className="text-[#C99A45]" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-[#174D35]">Gemini AI Resort Intelligence</h1>
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                Phase 6 Active
              </span>
            </div>
            <p className="text-xs text-gray-500">Real-time resort advisory, revenue optimization & guest communication</p>
          </div>
        </div>

        <button
          onClick={() =>
            setMessages([
              {
                role: "assistant",
                content: "Conversation cleared. How can I assist you with Resort360 operations today?",
                time: new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }),
              },
            ])
          }
          className="self-start sm:self-auto rounded-xl border border-[#E1E9DF] bg-white px-3 py-1.5 text-xs font-semibold text-gray-600 hover:bg-[#F5F7F1]"
        >
          Clear Chat
        </button>
      </div>

      {/* Quick Prompts Bar */}
      <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
        {QUICK_PROMPTS.map((qp, idx) => {
          const Icon = qp.icon;
          return (
            <button
              key={idx}
              onClick={() => handleSend(qp.prompt)}
              className="flex shrink-0 items-center gap-1.5 rounded-xl border border-[#E1E9DF] bg-white px-3 py-1.5 text-xs font-medium text-[#174D35] shadow-xs hover:border-[#236B45] hover:bg-[#F5F7F1] transition-all"
            >
              <Icon size={14} className="text-[#236B45]" />
              {qp.label}
            </button>
          );
        })}
      </div>

      {/* Chat Container */}
      <div className="flex-1 overflow-y-auto rounded-2xl border border-[#E1E9DF] bg-white p-4 shadow-xs space-y-4">
        {messages.map((m, idx) => {
          const isUser = m.role === "user";
          return (
            <div
              key={idx}
              className={`flex gap-3 ${isUser ? "flex-row-reverse" : "flex-row"}`}
            >
              {/* Avatar */}
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${
                  isUser
                    ? "bg-[#236B45] text-white"
                    : "bg-[#E9DFC8] text-[#174D35]"
                }`}
              >
                {isUser ? <UserIcon size={16} /> : <Bot size={16} />}
              </div>

              {/* Message Box */}
              <div
                className={`group relative max-w-[90%] sm:max-w-[82%] rounded-2xl p-3.5 sm:p-4 text-xs sm:text-sm leading-relaxed ${
                  isUser
                    ? "bg-[#236B45] text-white shadow-xs"
                    : "border border-[#E1E9DF] bg-[#F5F7F1]/70 text-gray-800"
                }`}
              >
                <div className="whitespace-pre-wrap font-sans">{m.content}</div>

                <div
                  className={`mt-2 flex items-center justify-between text-[10px] ${
                    isUser ? "text-white/70" : "text-gray-400"
                  }`}
                >
                  <span>{m.time}</span>
                  {!isUser && (
                    <button
                      onClick={() => copyToClipboard(m.content, idx)}
                      className="ml-3 flex items-center gap-1 hover:text-[#174D35]"
                      title="Copy content"
                    >
                      {copiedIndex === idx ? (
                        <>
                          <Check size={12} className="text-emerald-600" />
                          <span className="text-emerald-600">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy size={12} />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {loading && (
          <div className="flex gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#E9DFC8] text-[#174D35]">
              <Bot size={16} />
            </div>
            <div className="flex items-center gap-2 rounded-2xl border border-[#E1E9DF] bg-[#F5F7F1] px-4 py-3 text-xs text-gray-500">
              <RefreshCw size={14} className="animate-spin text-[#236B45]" />
              Gemini AI is analyzing live resort data and formulating insights...
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="mt-3 flex gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask Gemini AI (e.g. 'How can we increase dinner revenue?', 'Draft guest checkout invoice note')..."
          className="flex-1 rounded-xl border border-[#DCE6DA] bg-white px-4 py-3 text-sm text-[#174D35] placeholder-gray-400 focus:border-[#236B45] focus:outline-hidden shadow-xs"
        />
        <button
          type="submit"
          disabled={!input.trim() || loading}
          className="flex items-center gap-2 rounded-xl bg-[#236B45] px-5 py-3 text-sm font-bold text-white shadow-md hover:bg-[#174D35] disabled:opacity-50"
        >
          <Send size={16} />
          <span className="hidden sm:inline">Ask AI</span>
        </button>
      </form>
    </div>
  );
}
