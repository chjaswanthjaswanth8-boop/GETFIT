import React, { useState, useRef, useEffect } from 'react';
import {
  Bot,
  Send,
  Sparkles,
  User,
  Flame,
  UtensilsCrossed,
  Droplet,
  Footprints,
  Dumbbell,
  CheckCircle2
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  stats?: any;
}

export const FitnessAssistantPage: React.FC = () => {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: `### 👋 Greetings Athlete! I am GETFIT AI, your personal sports science & nutrition coach.

I am connected directly to your live database stats. I know your daily calories, protein threshold, hydration level, steps progress, and scheduled workout split.

Ask me anything or tap one of the suggested prompts below!`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [input, setInput] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const suggestedPrompts = [
    "How much protein have I consumed today?",
    "How many calories are remaining?",
    "What workout should I do today?",
    "Did I complete my water target?",
    "Suggest improvements to my workout routine.",
    "Am I meeting my daily protein target?"
  ];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async (messageText?: string) => {
    const textToSend = messageText || input;
    if (!textToSend.trim() || loading) return;

    const userMessage: Message = {
      role: 'user',
      content: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMessage]);
    if (!messageText) setInput('');
    setLoading(true);

    try {
      const res = await api.chatWithAi(textToSend);
      const assistantMessage: Message = {
        role: 'assistant',
        content: res.answer,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        stats: res.live_stats_used
      };
      setMessages(prev => [...prev, assistantMessage]);
    } catch (err: any) {
      setMessages(prev => [
        ...prev,
        {
          role: 'assistant',
          content: 'Sorry, I encountered an issue retrieving your live stats. Please try again.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4 animate-in fade-in duration-300 pb-16 flex flex-col h-[calc(100vh-120px)]">
      {/* Header */}
      <div className="glass-panel rounded-3xl p-4 sm:p-6 border border-zinc-800 shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center">
              <Bot className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-black text-white">GETFIT AI Coach</h2>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  Live DB Synced
                </span>
              </div>
              <p className="text-[11px] text-zinc-400">
                Grounding answers in your actual verified calories, macros, hydration, and training logs.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Chat Messages Container */}
      <div className="flex-1 glass-panel rounded-3xl p-4 sm:p-6 border border-zinc-800 overflow-y-auto space-y-4">
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`flex items-start gap-3 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}
          >
            <div
              className={`w-8 h-8 rounded-xl shrink-0 flex items-center justify-center text-xs font-bold ${
                m.role === 'user'
                  ? 'bg-zinc-800 text-white border border-zinc-700'
                  : 'bg-emerald-500 text-black shadow-md shadow-emerald-500/20'
              }`}
            >
              {m.role === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-5 h-5" />}
            </div>

            <div
              className={`max-w-[85%] sm:max-w-[75%] rounded-3xl p-4 text-xs leading-relaxed ${
                m.role === 'user'
                  ? 'bg-emerald-500 text-black font-semibold rounded-tr-none'
                  : 'bg-zinc-900/90 text-zinc-200 border border-zinc-800 rounded-tl-none space-y-2'
              }`}
            >
              <div className="prose prose-invert prose-sm max-w-none whitespace-pre-wrap">
                {m.content}
              </div>

              {m.stats && (
                <div className="mt-3 pt-3 border-t border-zinc-800 text-[10px] text-zinc-400 flex flex-wrap gap-2">
                  <span className="bg-zinc-950 px-2 py-0.5 rounded-lg border border-zinc-800">
                    🔥 Cals: {m.stats.calories}
                  </span>
                  <span className="bg-zinc-950 px-2 py-0.5 rounded-lg border border-zinc-800">
                    🥩 Protein: {m.stats.protein}
                  </span>
                  <span className="bg-zinc-950 px-2 py-0.5 rounded-lg border border-zinc-800">
                    💧 Water: {m.stats.water}
                  </span>
                  <span className="bg-zinc-950 px-2 py-0.5 rounded-lg border border-zinc-800">
                    👟 Steps: {m.stats.steps}
                  </span>
                </div>
              )}

              <span className={`block text-[9px] mt-1 ${m.role === 'user' ? 'text-black/60 text-right' : 'text-zinc-500'}`}>
                {m.timestamp}
              </span>
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex items-center gap-2 text-xs text-emerald-400 font-bold p-3 bg-emerald-500/10 rounded-2xl w-fit">
            <Sparkles className="w-4 h-4 animate-spin" />
            <span>AI Coach is reading your database stats & formulating response...</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Quick Question Chips */}
      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none shrink-0">
        {suggestedPrompts.map((prompt, idx) => (
          <button
            key={idx}
            onClick={() => handleSend(prompt)}
            className="px-3 py-1.5 rounded-xl bg-zinc-900/80 hover:bg-zinc-800 border border-zinc-800 text-[11px] text-zinc-300 hover:text-emerald-400 whitespace-nowrap transition-colors shrink-0"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Chat Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="glass-panel rounded-3xl p-2 border border-zinc-800 flex items-center gap-2 shrink-0"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask anything about your calories, protein, split, hydration..."
          className="flex-1 bg-transparent px-4 py-2.5 text-xs text-white focus:outline-none placeholder:text-zinc-500"
        />
        <button
          type="submit"
          disabled={!input.trim() || loading}
          className="p-3 rounded-2xl bg-neon-btn disabled:opacity-40 shadow-md transition-transform active:scale-95"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};

