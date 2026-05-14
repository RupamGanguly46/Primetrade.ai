import { useState, useRef, useEffect } from 'react';
import { useWorkspace } from '../context/WorkspaceContext';

const ChatPanel = () => {
  const { messages, sendMessage, chatLoading, error } = useWorkspace();
  const [input, setInput] = useState('');
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, chatLoading]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!input.trim() || chatLoading) return;
    sendMessage(input);
    setInput('');
  };

  return (
    <div className="flex flex-col h-full bg-[#0a0e17] rounded-xl overflow-hidden border border-[rgba(255,255,255,0.05)] shadow-lg relative">
      {/* Header */}
      <div className="bg-[#111827] px-6 py-4 border-b border-[rgba(255,255,255,0.05)] flex items-center gap-3 shrink-0">
        <div className="w-8 h-8 rounded-full bg-[rgba(99,102,241,0.1)] flex items-center justify-center text-[var(--accent-1)] border border-[rgba(99,102,241,0.2)]">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2a9 9 0 0 1 9 9c0 5-4 9-9 9-5 0-9-4-9-9s4-9 9-9z"/><path d="M8 12h.01"/><path d="M12 12h.01"/><path d="M16 12h.01"/></svg>
        </div>
        <div>
          <h3 className="font-semibold text-[var(--text-primary)]">Agentic Analysis</h3>
          <p className="text-xs text-[var(--text-secondary)]">Ask questions or request graphs</p>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center opacity-50">
            <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="mb-4"><path d="M12 2a9 9 0 0 1 9 9c0 5-4 9-9 9-5 0-9-4-9-9s4-9 9-9z"/><path d="M8 12h.01"/><path d="M12 12h.01"/><path d="M16 12h.01"/></svg>
            <p>Upload a CSV file and ask me to analyze it.</p>
            <p className="text-sm mt-2">Example: "Generate a heatmap of trading volume by coin"</p>
          </div>
        )}

        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] rounded-2xl px-5 py-3 ${
              msg.role === 'user' 
                ? 'bg-gradient-to-r from-blue-500/20 to-pink-500/20 backdrop-blur-md border border-white/10 text-white shadow-[0_4px_12px_rgba(99,102,241,0.2)]' 
                : 'bg-[#1f2937] text-[var(--text-primary)] border border-[rgba(255,255,255,0.05)]'
            }`}>
              <p className="whitespace-pre-wrap text-sm leading-relaxed">{msg.content}</p>
            </div>
          </div>
        ))}
        
        {chatLoading && (
          <div className="flex justify-start">
            <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl px-5 py-4 flex gap-1.5 items-center shadow-lg">
              <span className="w-2 h-2 bg-accent-1 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
              <span className="w-2 h-2 bg-accent-2 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
              <span className="w-2 h-2 bg-accent-3 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {error && (
        <div className="px-6 py-3 bg-[var(--danger-bg)] border-t border-[var(--danger)] text-[var(--danger)] text-xs shrink-0 max-h-32 overflow-y-auto break-all whitespace-pre-wrap custom-scrollbar">
          <span className="font-bold mb-1 block">Execution Error:</span>
          {error}
        </div>
      )}

      {/* Input */}
      <div className="p-4 bg-[#111827] border-t border-[rgba(255,255,255,0.05)] shrink-0">
        <form onSubmit={handleSubmit} className="relative flex items-end gap-2">
          <textarea 
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSubmit(e);
              }
            }}
            placeholder="Type your prompt here... (Shift+Enter for new line)"
            className="w-full bg-[#1f2937] border border-[rgba(255,255,255,0.1)] rounded-xl py-3 pl-4 pr-12 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-1)] resize-none transition-colors"
            rows="2"
            disabled={chatLoading}
          />
          <button 
            type="submit" 
            disabled={!input.trim() || chatLoading}
            className="absolute right-3 bottom-3 p-2 rounded-lg bg-[var(--accent-1)] text-white hover:bg-[var(--accent-2)] disabled:opacity-50 disabled:bg-[var(--text-muted)] transition-colors flex items-center justify-center shadow-md"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
          </button>
        </form>
      </div>
    </div>
  );
};

export default ChatPanel;
