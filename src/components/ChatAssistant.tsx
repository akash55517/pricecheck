/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { MessageSquare, Send, Bot, User, X, Sparkles, ChevronDown, RefreshCw } from 'lucide-react';
import { ChatMessage, ProductDetails } from '../types';

interface ChatAssistantProps {
  activeProduct: ProductDetails | null;
}

export default function ChatAssistant({ activeProduct }: ChatAssistantProps) {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'm-init',
      sender: 'assistant',
      text: "Namaste! I am your PriceCheck shopping assistant. Browse products, upload photographs, or type any gadget name. I'll search and explain specification details, calculate delivery fee variations, check coupon deals, and find the cleanest store match!",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [inputText, setInputText] = useState<string>('');
  const [isSending, setIsSending] = useState<boolean>(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isOpen]);

  // Pre-seed helper options
  const defaultSuggestions = [
    "What's the best option here?",
    "Explain key specification specs",
    "Cheaper alternatives check",
    "Verify seller trust index details"
  ];

  const handleSendMessage = async (textToSend: string) => {
    if (!textToSend.trim() || isSending) return;

    const userMessage: ChatMessage = {
      id: `m-u-${Date.now()}`,
      sender: 'user',
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputText('');
    setIsSending(true);

    try {
      const response = await fetch('/api/assistant/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: textToSend,
          chatHistory: messages,
          activeProductContext: activeProduct
        })
      });

      const data = await response.json();
      
      const botMessage: ChatMessage = {
        id: `m-b-${Date.now()}`,
        sender: 'assistant',
        text: data.text || "I apologize, but I encountered an issue querying the shopping companion stream. Please try again shortly.",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setMessages((prev) => [...prev, botMessage]);
    } catch (err) {
      console.error("Chat error:", err);
      const errorMessage: ChatMessage = {
        id: `m-b-err-${Date.now()}`,
        sender: 'assistant',
        text: "Connecting status interrupted. Please ensure your Express developer server is rebooted.",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div id="ai-chat-assistant-container" className="fixed bottom-6 right-6 z-40">
      {/* Floating Sparkle Toggle button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="flex items-center gap-2 px-5 py-4.5 rounded-full bg-gradient-to-r from-[#0A84FF] to-blue-600 text-white hover:shadow-xl hover:shadow-blue-500/20 hover:scale-105 active:scale-95 transition-all cursor-pointer border border-blue-400/20"
        >
          <MessageSquare size={20} className="animate-pulse" />
          <span className="text-xs font-sans font-bold uppercase tracking-wider">AI Shopping Assistant</span>
          {activeProduct && (
            <span className="w-2 h-2 rounded-full bg-emerald-400 ring-2 ring-emerald-500 animate-ping absolute right-1.5 top-1.5" />
          )}
        </button>
      )}

      {/* Expanded Chat Drawer */}
      {isOpen && (
        <div id="ai-chat-drawer-panel" className="w-[325px] sm:w-[380px] h-[500px] bg-gray-950 border border-gray-800 rounded-3xl shadow-2xl flex flex-col overflow-hidden">
          
          {/* Header */}
          <div className="p-4 bg-gray-900 border-b border-gray-800 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-[#0A84FF]/10 text-[#0A84FF]">
                <Bot size={18} />
              </div>
              <div>
                <h4 className="font-sans font-bold text-sm text-white flex items-center gap-1">
                  PriceCheck Copilot
                  <Sparkles size={12} className="text-blue-400" />
                </h4>
                {activeProduct ? (
                  <p className="text-[10px] text-emerald-400 font-sans truncate max-w-[180px]">
                    Viewing specs: {activeProduct.brand} {activeProduct.name}
                  </p>
                ) : (
                  <p className="text-[10px] text-gray-500 font-sans">Ready to audit pricing and deals</p>
                )}
              </div>
            </div>

            <button
              onClick={() => setIsOpen(false)}
              className="p-1 rounded-full text-gray-400 hover:text-white hover:bg-gray-800 transition-colors"
            >
              <X size={16} />
            </button>
          </div>

          {/* Messages Area */}
          <div
            ref={scrollRef}
            className="flex-1 p-4 overflow-y-auto space-y-4 scrollbar-thin select-text"
          >
            {messages.map((msg) => {
              const isBot = msg.sender === 'assistant';
              return (
                <div key={msg.id} className={`flex gap-2 ${isBot ? 'justify-start' : 'justify-end'}`}>
                  {isBot && (
                    <div className="h-7 w-7 rounded-lg bg-gray-900 flex items-center justify-center border border-gray-800 text-gray-400 shrink-0 select-none">
                      <Bot size={14} />
                    </div>
                  )}

                  <div className={`max-w-[80%] rounded-2xl p-3 text-xs leading-relaxed space-y-1 font-sans font-medium ${
                    isBot
                      ? 'bg-gray-900/60 text-gray-200 border border-gray-850'
                      : 'bg-[#0A84FF] text-white'
                  }`}>
                    <p className="whitespace-pre-line">{msg.text}</p>
                    <span className={`block text-[8px] text-right ${isBot ? 'text-gray-500' : 'text-blue-250'}`}>
                      {msg.timestamp}
                    </span>
                  </div>

                  {!isBot && (
                    <div className="h-7 w-7 rounded-lg bg-blue-600 flex items-center justify-center text-white shrink-0 select-none">
                      <User size={14} />
                    </div>
                  )}
                </div>
              );
            })}

            {isSending && (
              <div className="flex gap-2 justify-start">
                <div className="h-7 w-7 rounded-lg bg-gray-900 flex items-center justify-center border border-gray-800 text-gray-400 shrink-0">
                  <Bot size={14} />
                </div>
                <div className="rounded-2xl p-3 bg-gray-900/60 border border-gray-850 text-xs text-gray-400 flex items-center gap-1.5 font-sans">
                  <RefreshCw size={12} className="animate-spin text-blue-400" />
                  Analyzing market matrices...
                </div>
              </div>
            )}
          </div>

          {/* Prompt suggestions section */}
          {messages.length < 5 && (
            <div className="px-4 py-2 bg-gray-950 border-t border-gray-900/50 flex flex-wrap gap-1.5 select-none">
              {defaultSuggestions.map((s, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSendMessage(s)}
                  className="px-2.5 py-1 text-[10px] rounded-lg bg-gray-900 border border-gray-800 text-gray-450 hover:text-white hover:bg-gray-805 transition-colors cursor-pointer"
                >
                  {s}
                </button>
              ))}
            </div>
          )}

          {/* Footer Input */}
          <div className="p-3 bg-gray-900/80 border-t border-gray-800">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage(inputText);
              }}
              className="flex items-center gap-1.5"
            >
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder={activeProduct ? `Ask about "${activeProduct.name}"...` : "Type a compare request..."}
                className="flex-1 px-3 py-2 text-xs rounded-xl bg-gray-950 border border-gray-800 focus:outline-none focus:border-[#0A84FF] text-white placeholder-gray-500 font-sans"
              />
              <button
                type="submit"
                disabled={!inputText.trim() || isSending}
                className="p-2 rounded-xl bg-[#0A84FF] text-white hover:bg-opacity-95 disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
              >
                <Send size={14} />
              </button>
            </form>
          </div>

        </div>
      )}
    </div>
  );
}
