
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Bot,
  X,
  MessageCircle,
  Sparkles,
  Send,
  Trash2,
  Leaf,
  RotateCcw,
  LoaderCircle,
} from "lucide-react";

interface ChatMessage {
  role: "user" | "model";
  text: string;
}

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const suggestedQuestions = [
  "Which waste category should I choose?",
  "How do I recycle plastic?",
  "How does EcoCycle pickup work?",
];

const welcomeMessage =
  "Hello! I'm your EcoCycle Recycling Assistant. 🌱 Ask me anything about waste categories, recycling methods, accepted materials, or how to use EcoCycle. How can I help you today?";

// Gemini expects conversation messages with alternating roles.
// This also combines consecutive user messages after a failed request.
const normalizeConversation = (
  messages: ChatMessage[]
): ChatMessage[] => {
  const normalized: ChatMessage[] = [];

  for (const message of messages) {
    const previous = normalized[normalized.length - 1];

    if (previous && previous.role === message.role) {
      previous.text = `${previous.text}\n${message.text}`;
    } else {
      normalized.push({ ...message });
    }
  }

  return normalized;
};

export default function RecyclingAIButton() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Keep the latest message visible.
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages, isLoading, error]);

  // Focus the input when the chat opens.
  useEffect(() => {
    if (isOpen) {
      const timeout = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 250);

      return () => window.clearTimeout(timeout);
    }
  }, [isOpen]);

  const sendMessage = useCallback(
    async (
      messageText: string,
      previousMessages: ChatMessage[] = messages
    ) => {
      const trimmedMessage = messageText.trim();

      if (!trimmedMessage || isLoading) {
        return;
      }

      if (trimmedMessage.length > 2000) {
        setError("Please keep your message under 2,000 characters.");
        return;
      }

      const userMessage: ChatMessage = {
        role: "user",
        text: trimmedMessage,
      };

      const updatedMessages = [
        ...previousMessages,
        userMessage,
      ];

      setMessages(updatedMessages);
      setInput("");
      setError("");
      setIsLoading(true);

      try {
        const conversation = normalizeConversation(updatedMessages);

        const response = await fetch(`${API_URL}/api/ai/chat`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            messages: conversation,
          }),
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.message ||
              "Unable to get a response. Please try again."
          );
        }

        const assistantReply = result.data?.reply;

        if (
          typeof assistantReply !== "string" ||
          !assistantReply.trim()
        ) {
          throw new Error(
            "The AI assistant returned an empty response. Please try again."
          );
        }

        setMessages((currentMessages) => [
          ...currentMessages,
          {
            role: "model",
            text: assistantReply.trim(),
          },
        ]);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong. Please try again."
        );
      } finally {
        setIsLoading(false);
      }
    },
    [messages, isLoading]
  );

  const handleSend = () => {
    void sendMessage(input);
  };

  const handleRetry = () => {
    const lastUserMessageIndex = messages.findLastIndex(
      (message) => message.role === "user"
    );

    if (lastUserMessageIndex === -1) {
      return;
    }

    const lastUserMessage = messages[lastUserMessageIndex];

    const previousMessages = messages.slice(
      0,
      lastUserMessageIndex
    );

    setMessages(previousMessages);

    void sendMessage(lastUserMessage.text, previousMessages);
  };

  const handleNewChat = () => {
    if (isLoading) {
      return;
    }

    setMessages([]);
    setInput("");
    setError("");
  };

  const handleKeyDown = (
    event: React.KeyboardEvent<HTMLTextAreaElement>
  ) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-[60] sm:bottom-7 sm:right-7">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 15, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="absolute bottom-[calc(100%+14px)] right-0 flex h-[min(570px,calc(100dvh-120px))] w-[min(390px,calc(100vw-32px))] flex-col overflow-hidden rounded-2xl border border-[#C3C8BA] bg-[#FAF9F4] shadow-2xl"
          >
            {/* Header */}
            <div className="flex shrink-0 items-center justify-between bg-[#284615] px-4 py-3.5 text-white">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15">
                  <Bot size={22} />
                </div>

                <div>
                  <h2 className="font-heading text-base font-bold">
                    Recycling AI
                  </h2>

                  <div className="flex items-center gap-1.5 text-xs text-white/75">
                    <span className="h-2 w-2 rounded-full bg-[#A8D58B]" />
                    EcoCycle Waste Assistant
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleNewChat}
                  disabled={isLoading}
                  aria-label="Start a new chat"
                  title="New chat"
                  className="rounded-full p-2 transition-colors hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <RotateCcw size={17} />
                </button>

                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Close Recycling AI"
                  className="rounded-full p-2 transition-colors hover:bg-white/15"
                >
                  <X size={19} />
                </button>
              </div>
            </div>

            {/* Conversation */}
            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
              {messages.length === 0 ? (
                <div className="flex min-h-full flex-col">
                  <div className="mb-4 flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#E3E3DE] text-[#284615]">
                    <Sparkles size={22} />
                  </div>

                  <h3 className="font-heading text-lg font-bold text-[#1B1C19]">
                    How can I help you?
                  </h3>

                  <p className="mt-2 text-sm leading-6 text-[#556349]">
                    {welcomeMessage}
                  </p>

                  <div className="mt-6">
                    <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-[#777D70]">
                      Suggested questions
                    </p>

                    <div className="flex flex-col gap-2">
                      {suggestedQuestions.map((question) => (
                        <button
                          key={question}
                          type="button"
                          disabled={isLoading}
                          onClick={() => void sendMessage(question)}
                          className="rounded-xl border border-[#D9DDD2] bg-white px-3 py-3 text-left text-sm text-[#3F5E2A] transition-colors hover:border-[#82916F] hover:bg-[#F1F3EC] disabled:opacity-50"
                        >
                          <span className="flex items-center gap-2">
                            <MessageCircle
                              size={15}
                              className="shrink-0"
                            />
                            {question}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="mt-auto pt-5">
                    <div className="rounded-xl bg-[#F0F1EB] p-3">
                      <div className="flex items-start gap-2 text-xs leading-5 text-[#556349]">
                        <Leaf
                          size={16}
                          className="mt-0.5 shrink-0"
                        />
                        <p>
                          Let's make waste management smarter and
                          build a cleaner tomorrow together.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  {messages.map((message, index) => (
                    <div
                      key={`${index}-${message.role}`}
                      className={`flex items-end gap-2 ${
                        message.role === "user"
                          ? "justify-end"
                          : "justify-start"
                      }`}
                    >
                      {message.role === "model" && (
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#E3E3DE] text-[#284615]">
                          <Bot size={17} />
                        </div>
                      )}

                      <div
                        className={`max-w-[83%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-3 text-sm leading-6 ${
                          message.role === "user"
                            ? "rounded-br-sm bg-[#284615] text-white"
                            : "rounded-bl-sm border border-[#E2E4DC] bg-white text-[#30352B]"
                        }`}
                      >
                        {message.text}
                      </div>
                    </div>
                  ))}

                  {isLoading && (
                    <div className="flex items-end gap-2">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#E3E3DE] text-[#284615]">
                        <Bot size={17} />
                      </div>

                      <div className="flex items-center gap-2 rounded-2xl rounded-bl-sm border border-[#E2E4DC] bg-white px-4 py-3">
                        <LoaderCircle
                          size={15}
                          className="animate-spin text-[#556349]"
                        />
                        <span className="text-xs text-[#777D70]">
                          Thinking...
                        </span>
                      </div>
                    </div>
                  )}

                  {error && (
                    <div className="ml-10 rounded-xl border border-[#E8C7B8] bg-[#FFF4EF] p-3">
                      <p className="text-xs leading-5 text-[#9B442B]">
                        {error}
                      </p>

                      <button
                        type="button"
                        onClick={handleRetry}
                        disabled={isLoading}
                        className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#9B442B] hover:underline disabled:opacity-50"
                      >
                        <RotateCcw size={13} />
                        Try again
                      </button>
                    </div>
                  )}
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <div className="shrink-0 border-t border-[#E0E3D9] bg-[#FAF9F4] p-3">
              {error && messages.length === 0 && (
                <p className="mb-2 text-xs text-[#9B442B]">
                  {error}
                </p>
              )}

              <div className="flex items-end gap-2 rounded-xl border border-[#D5D9CE] bg-white p-2 transition-colors focus-within:border-[#82916F]">
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={(event) => {
                    setInput(event.target.value);
                    if (error) setError("");
                  }}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask about recycling..."
                  rows={1}
                  maxLength={2000}
                  disabled={isLoading}
                  className="max-h-24 min-h-9 flex-1 resize-none bg-transparent px-2 py-2 text-sm text-[#30352B] outline-none placeholder:text-[#9A9F92] disabled:opacity-60"
                />

                <button
                  type="button"
                  onClick={handleSend}
                  disabled={!input.trim() || isLoading}
                  aria-label="Send message"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#284615] text-white transition-colors hover:bg-[#3F5E2A] disabled:cursor-not-allowed disabled:bg-[#B7BCAF]"
                >
                  {isLoading ? (
                    <LoaderCircle
                      size={17}
                      className="animate-spin"
                    />
                  ) : (
                    <Send size={17} />
                  )}
                </button>
              </div>

              <div className="mt-2 flex items-center justify-between px-1">
                <p className="text-[10px] text-[#858B7D]">
                  Powered by Gemini AI
                </p>

                <p className="text-[10px] text-[#858B7D]">
                  {input.length}/2000
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Button */}
      <motion.button
        type="button"
        onClick={() => setIsOpen((previous) => !previous)}
        whileHover={{ y: -3 }}
        whileTap={{ scale: 0.96 }}
        aria-expanded={isOpen}
        aria-label={isOpen ? "Close Recycling AI" : "Open Recycling AI"}
        title={isOpen ? "Close chat" : "Open chat"}
        className="flex h-14 w-14 items-center justify-center rounded-full border border-white/10 bg-[#284615] text-white shadow-xl transition-colors hover:bg-[#3F5E2A]"
      >
        {isOpen ? <X size={22} /> : <Bot size={23} />}
      </motion.button>
    </div>
  );
}
