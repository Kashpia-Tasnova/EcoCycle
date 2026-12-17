
"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Bot,
  X,
  MessageCircle,
  Sparkles,
} from "lucide-react";

export default function RecyclingAIButton() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="fixed bottom-5 right-5 z-[60] sm:bottom-7 sm:right-7">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 15, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="absolute bottom-[calc(100%+14px)] right-0 w-[min(340px,calc(100vw-40px))] overflow-hidden rounded-2xl border border-[#C3C8BA] bg-[#FAF9F4] shadow-2xl"
          >
            {/* Panel Header */}
            <div className="flex items-center justify-between bg-[#284615] p-4 text-white">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15">
                  <Bot size={22} />
                </div>

                <div>
                  <h2 className="font-heading text-base font-bold">
                    Recycling AI
                  </h2>
                  <p className="text-xs text-white/75">
                    EcoCycle Waste Assistant
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close Recycling AI"
                className="rounded-full p-2 transition-colors hover:bg-white/15"
              >
                <X size={19} />
              </button>
            </div>

            {/* Panel Content */}
            <div className="p-5">
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-[#E3E3DE] text-[#284615]">
                <Sparkles size={22} />
              </div>

              <h3 className="font-heading text-lg font-bold text-[#1B1C19]">
                How can I help you?
              </h3>

              <p className="mt-2 text-sm leading-6 text-[#43483E]">
                Ask about waste categories, recycling methods, accepted
                materials and responsible waste disposal.
              </p>

              <div className="mt-4 rounded-lg bg-[#F5F4EF] p-3">
                <div className="flex items-start gap-2 text-sm text-[#556349]">
                  <MessageCircle size={17} className="mt-0.5 shrink-0" />
                  <p>
                    Your AI assistant will be connected to Gemini when
                    we implement the chatbot functionality.
                  </p>
                </div>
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
        className="flex items-center gap-3 rounded-full border border-white/10 bg-[#284615] px-5 py-4 text-sm font-semibold text-white shadow-xl transition-colors hover:bg-[#3F5E2A]"
      >
        {isOpen ? <X size={20} /> : <Bot size={21} />}
        <span>Recycling AI</span>
      </motion.button>
    </div>
  );
}
