"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { GitHubIcon } from "@/components/icons/github-icon";
import { siteConfig } from "@/config/site";
import { marketingConfig } from "@/config/marketing";
import { PLAN_DEFINITIONS } from "@/config/plans.config";
import { MAX_DOCUMENT_FILE_SIZE_LABEL } from "@/lib/document-constraints";
import {
  Sparkles,
  Upload,
  Code,
  ArrowRight,
  Check,
  ChevronDown,
  Settings,
  BarChart3,
  Globe,
  Sliders,
  FileText,
  Lock,
  ShieldCheck,
  Cloud,
  Server,
  Copy,
  Users,
  ExternalLink,
  MessageSquareText,
} from "lucide-react";

interface ChatMessage {
  id: string;
  sender: "user" | "bot";
  text: string;
  citations?: string[];
  timestamp: string;
}

const PRESETS = [
  {
    question: "How does document ingestion work?",
    answer:
      "Upload PDF, DOCX, Markdown (.md), or TXT files up to 10 MB each. Content is extracted, split into semantic chunks, and indexed as 768-dimension vector embeddings in Supabase pgvector so answers stay grounded in your docs.",
    citations: ["product-guide.pdf", "getting-started.md"],
  },
  {
    question: "Can I add content from a web URL?",
    answer:
      "Yes! Paste any public documentation or FAQ URL to extract clean page text on demand, split it into chunks, and index it right alongside your uploaded files in your workspace knowledge base.",
    citations: ["https://docs.example.com/setup"],
  },
  {
    question: "How do I embed the chat widget?",
    answer: `Copy the single async script tag from your ${siteConfig.name} widget settings — powered by your unique data-widget-id — and paste it into your website. You can restrict allowed domains, toggle widgets on or off, and run multiple widgets per workspace.`,
    citations: ["widget-settings.md"],
  },
];

export function LandingPageClient() {
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: "init",
      sender: "bot",
      text: `Hi! I'm the ${siteConfig.name} AI Assistant. Click one of the sample questions to see how I answer from your documentation with source citations.`,
      timestamp: "12:00 PM",
    },
  ]);
  const [isTyping, setIsTyping] = useState(false);
  const [activePresetIndex, setActivePresetIndex] = useState<number | null>(null);
  const [activeStep, setActiveStep] = useState(1);
  const [isYearly, setIsYearly] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [copiedSnippet, setCopiedSnippet] = useState(false);
  const nextMsgIdRef = useRef(0);

  const embedSnippet = `<script src="${siteConfig.url}/widget.js" data-widget-id="your-widget-id" async></script>`;

  const handlePresetClick = (index: number) => {
    if (isTyping) return;
    const preset = PRESETS[index];
    setActivePresetIndex(index);

    const timeString = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });

    nextMsgIdRef.current += 1;
    const userMsg: ChatMessage = {
      id: `user-${nextMsgIdRef.current}`,
      sender: "user",
      text: preset.question,
      timestamp: timeString,
    };

    setChatMessages((prev) => [...prev, userMsg]);
    setIsTyping(true);

    setTimeout(() => {
      setIsTyping(false);
      nextMsgIdRef.current += 1;
      const botMsg: ChatMessage = {
        id: `bot-${nextMsgIdRef.current}`,
        sender: "bot",
        text: preset.answer,
        citations: preset.citations,
        timestamp: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };
      setChatMessages((prev) => [...prev, botMsg]);
    }, 1200);
  };

  const handleResetChat = () => {
    setChatMessages([
      {
        id: "init",
        sender: "bot",
        text: `Hi! I'm the ${siteConfig.name} AI Assistant. Click one of the sample questions to see how I answer from your documentation with source citations.`,
        timestamp: "12:00 PM",
      },
    ]);
    setIsTyping(false);
    setActivePresetIndex(null);
  };

  const handleCopySnippet = async () => {
    try {
      await navigator.clipboard.writeText(embedSnippet);
      setCopiedSnippet(true);
      setTimeout(() => setCopiedSnippet(false), 2000);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  };

  const toggleFaq = (index: number) => {
    setOpenFaqIndex(openFaqIndex === index ? null : index);
  };

  const planCtaMap: Record<string, string> = {
    free: "Get Started Free",
    starter: "Start Starter Plan",
    pro: "Start Pro Plan",
    business: "Get Business Plan",
  };

  const plans = Object.values(PLAN_DEFINITIONS).map((plan) => {
    const annualFullPrice = plan.priceMonthly * 12;
    const yearlySavings = Math.max(0, annualFullPrice - plan.priceYearly);
    const effectiveMonthlyWhenYearly =
      plan.priceYearly > 0 ? Math.round((plan.priceYearly / 12) * 100) / 100 : 0;

    return {
      id: plan.id,
      name: plan.name,
      description: plan.description,
      priceMonthly: plan.priceMonthly,
      priceYearlyMonthly: effectiveMonthlyWhenYearly,
      priceYearlyTotal: plan.priceYearly,
      yearlySavings,
      features: plan.featureHighlights,
      badge: plan.badge,
      popular: plan.id === "pro",
      cta: planCtaMap[plan.id] || `Choose ${plan.name}`,
      href: "/signup",
    };
  });

  const faqs = marketingConfig.faqs;
  const freeDocsLimit = PLAN_DEFINITIONS.free.quotas.max_documents;

  return (
    <>
      {/* Background Gradient Mesh */}
      <div className="absolute top-0 left-0 right-0 h-[600px] bg-[radial-gradient(circle_at_top,_rgba(99,102,241,0.08)_0%,_rgba(139,92,246,0.03)_50%,_rgba(0,0,0,0)_100%)] pointer-events-none z-0" />

      {/* HERO SECTION */}
      <section className="relative flex-1 flex flex-col justify-center items-center px-6 pt-16 pb-20 md:pt-24 md:pb-28 text-center max-w-7xl mx-auto z-10">
        {/* Open Source Pill Badge */}
        {siteConfig.links.github ? (
          <a
            href={siteConfig.links.github}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center space-x-2 bg-brand-50 dark:bg-brand-950/60 border border-brand-100 dark:border-brand-800 px-3.5 py-1.5 rounded-full text-xs font-semibold text-brand-700 dark:text-brand-300 mb-6 shadow-sm hover:border-brand-300 dark:hover:border-brand-600 transition-colors"
          >
            <GitHubIcon className="w-3.5 h-3.5" />
            <span>Open Source · Cloud SaaS &amp; Self-Hosted</span>
            <ArrowRight className="w-3 h-3" />
          </a>
        ) : (
          <div className="inline-flex items-center space-x-2 bg-brand-50 dark:bg-brand-950/60 border border-brand-100 dark:border-brand-800 px-3.5 py-1.5 rounded-full text-xs font-semibold text-brand-700 dark:text-brand-300 mb-6 shadow-sm transition-colors">
            <Sparkles className="w-3.5 h-3.5 text-brand-500 fill-brand-500" />
            <span>RAG-Powered Support Chat Widgets</span>
          </div>
        )}

        <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold font-display text-neutral-950 dark:text-white max-w-4xl tracking-tight leading-[1.1] md:leading-[1.15] mb-6 transition-colors">
          Turn Your Docs into an Instant{" "}
          <span className="bg-gradient-to-r from-brand-600 via-brand-500 to-ai-500 bg-clip-text text-transparent drop-shadow-sm">
            AI Support Chatbot
          </span>
        </h1>

        <p className="text-base sm:text-lg md:text-xl text-neutral-600 dark:text-neutral-300 max-w-2xl leading-relaxed mb-10 transition-colors">
          Upload PDF, DOCX, Markdown, or TXT files — or ingest a documentation URL — and embed a cited AI chat widget on your site in minutes. Use our hosted cloud instantly, or self-host for complete privacy.
        </p>

        <div className="flex flex-col sm:flex-row gap-3.5 justify-center w-full max-w-lg mb-6">
          <Link href="/signup" className="w-full sm:w-auto">
            <Button
              size="lg"
              className="w-full bg-brand-600 hover:bg-brand-700 text-white font-semibold shadow-lg shadow-brand-600/25 hover:shadow-brand-600/35 transition-all duration-200 flex items-center justify-center space-x-2"
            >
              <span>Get Started Free</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
          {siteConfig.links.github ? (
            <a
              href={siteConfig.links.github}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto"
            >
              <Button
                size="lg"
                variant="outline"
                className="w-full border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-600 font-semibold transition-all flex items-center justify-center space-x-2"
              >
                <GitHubIcon className="w-4 h-4" />
                <span>View on GitHub</span>
              </Button>
            </a>
          ) : (
            <a href="#how-it-works" className="w-full sm:w-auto">
              <Button
                size="lg"
                variant="outline"
                className="w-full border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 font-semibold transition-all"
              >
                See How It Works
              </Button>
            </a>
          )}
        </div>

        <p className="text-xs text-neutral-500 dark:text-neutral-400 mb-16">
          No credit card required on Free Trial ·{" "}
          <a
            href="#deployment-modes"
            className="underline underline-offset-2 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
          >
            Compare Cloud vs. Self-Hosted
          </a>
        </p>

        {/* INTERACTIVE CHAT WIDGET DEMO */}
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch text-left">
          {/* Pitch Panel */}
          <div className="lg:col-span-5 flex flex-col justify-center space-y-6">
            <h2 className="text-2xl font-bold font-display text-neutral-900 dark:text-white transition-colors">
              See the Widget in Action
            </h2>
            <p className="text-neutral-600 dark:text-neutral-300 text-sm leading-relaxed transition-colors">
              Instead of guessing, {siteConfig.name} searches your indexed knowledge base with semantic vector lookup and includes source citations alongside every reply.
            </p>

            <div className="space-y-3">
              <p className="text-xs font-bold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider">
                Try a sample question
              </p>
              <div className="flex flex-col space-y-2">
                {PRESETS.map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handlePresetClick(idx)}
                    disabled={isTyping}
                    className={`p-3 rounded-lg border text-xs text-left font-medium transition-all duration-200 flex items-center justify-between ${
                      activePresetIndex === idx
                        ? "bg-brand-50 dark:bg-brand-950/60 border-brand-300 dark:border-brand-500 text-brand-700 dark:text-brand-300 shadow-sm"
                        : "bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800/60 hover:border-neutral-300 dark:hover:border-neutral-700"
                    } disabled:opacity-50`}
                  >
                    <span>{preset.question}</span>
                    <ArrowRight
                      className={`w-3.5 h-3.5 text-neutral-400 shrink-0 ml-2 transition-transform duration-200 ${
                        activePresetIndex === idx
                          ? "translate-x-1 text-brand-500"
                          : ""
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-neutral-200 dark:border-neutral-800">
              <span className="text-xs text-neutral-500 dark:text-neutral-400 flex items-center">
                <span className="w-2 h-2 rounded-full bg-emerald-500 mr-2 animate-pulse" />
                Interactive Preview
              </span>
              <button
                type="button"
                onClick={handleResetChat}
                className="text-xs text-neutral-500 dark:text-neutral-400 hover:text-brand-600 dark:hover:text-brand-400 font-semibold transition-colors"
              >
                Clear History
              </button>
            </div>
          </div>

          {/* Simulated Chat Widget Frame */}
          <div className="lg:col-span-7 bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 shadow-xl overflow-hidden flex flex-col min-h-[440px] max-h-[500px]">
            {/* Widget Bar */}
            <div className="bg-gradient-to-r from-brand-600 to-ai-600 px-6 py-4 flex items-center justify-between text-white shrink-0">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center font-display font-bold text-xs">
                  AI
                </div>
                <div>
                  <h4 className="text-sm font-bold leading-none">
                    {siteConfig.defaultAssistantName}
                  </h4>
                  <span className="text-[10px] text-brand-100 flex items-center mt-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mr-1.5 animate-pulse" />
                    Answers from your knowledge base
                  </span>
                </div>
              </div>
              <div className="flex items-center space-x-2 text-white/80">
                <div className="w-2 h-2 rounded-full bg-white/20" />
                <div className="w-2 h-2 rounded-full bg-white/20" />
              </div>
            </div>

            {/* Chat Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-neutral-50/50 dark:bg-neutral-950/50">
              {chatMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col max-w-[85%] ${
                    msg.sender === "user"
                      ? "ml-auto items-end"
                      : "mr-auto items-start"
                  } animate-slide-up-fade`}
                >
                  <div
                    className={`p-3.5 text-sm leading-relaxed ${
                      msg.sender === "user"
                        ? "bg-brand-600 text-white rounded-2xl rounded-tr-sm"
                        : "bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-800 dark:text-neutral-200 rounded-2xl rounded-tl-sm shadow-sm"
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{msg.text}</p>

                    {msg.citations && msg.citations.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-neutral-100 dark:border-neutral-800">
                        <p className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider mb-1.5">
                          Sources Retrieved
                        </p>
                        <div className="flex flex-wrap gap-1">
                          {msg.citations.map((cite, cidx) => (
                            <span
                              key={cidx}
                              className="inline-flex items-center px-2 py-0.5 rounded bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300 text-[10px] font-medium border border-brand-100 dark:border-brand-800"
                            >
                              <FileText className="w-2.5 h-2.5 mr-1 text-brand-500" />
                              {cite}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                  <span className="text-[9px] text-neutral-400 mt-1">
                    {msg.timestamp}
                  </span>
                </div>
              ))}

              {isTyping && (
                <div className="flex flex-col items-start max-w-[85%] mr-auto">
                  <div className="p-3.5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl rounded-tl-sm shadow-sm flex items-center space-x-1">
                    <span
                      className="w-2 h-2 rounded-full bg-neutral-400 animate-typing-bounce"
                      style={{ animationDelay: "0ms" }}
                    />
                    <span
                      className="w-2 h-2 rounded-full bg-neutral-400 animate-typing-bounce"
                      style={{ animationDelay: "150ms" }}
                    />
                    <span
                      className="w-2 h-2 rounded-full bg-neutral-400 animate-typing-bounce"
                      style={{ animationDelay: "300ms" }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Simulated Input */}
            <div className="p-3 bg-white dark:bg-neutral-900 border-t border-neutral-200 dark:border-neutral-800 flex items-center space-x-2 shrink-0">
              <input
                type="text"
                disabled
                placeholder="Select a sample question to preview..."
                className="flex-1 bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-md px-3 py-2 text-xs text-neutral-400 focus:outline-none"
              />
              <Button
                size="sm"
                disabled
                className="bg-neutral-100 dark:bg-neutral-800 text-neutral-400"
              >
                Send
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* TECH STACK STRIP */}
      <section className="bg-white dark:bg-neutral-950 border-y border-neutral-200 dark:border-neutral-800 py-10 z-10 transition-colors duration-300">
        <div className="container mx-auto px-6 text-center">
          <p className="text-xs font-bold text-neutral-400 dark:text-neutral-500 uppercase tracking-widest mb-6">
            Built on a Modern, Open Stack
          </p>
          <div className="flex flex-wrap justify-center items-center gap-8 md:gap-14 text-neutral-500 dark:text-neutral-400 text-sm font-bold tracking-wider uppercase">
            <span>Next.js</span>
            <span>Supabase</span>
            <span>pgvector</span>
            <span>Tailwind CSS</span>
            <span>FastSpring</span>
          </div>
        </div>
      </section>

      {/* CORE FEATURES GRID */}
      <section id="features" className="py-20 md:py-28 max-w-7xl mx-auto px-6">
        <div className="text-center max-w-3xl mx-auto mb-16 md:mb-20">
          <span className="text-xs font-bold text-brand-600 dark:text-brand-400 uppercase tracking-widest bg-brand-50 dark:bg-brand-950/60 border border-brand-100 dark:border-brand-800 px-3 py-1 rounded-full">
            Core Features
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold font-display text-neutral-950 dark:text-white mt-4 leading-tight">
            Everything You Need to Launch <br className="hidden sm:inline" />
            a Reliable Support Widget
          </h2>
          <p className="text-neutral-600 dark:text-neutral-400 mt-4 text-base sm:text-lg">
            Focused on what works today — fast ingestion, grounded answers, clean embedding, and team workspaces.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          <div className="bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 p-6 shadow-sm hover:shadow-md hover:border-neutral-300 dark:hover:border-neutral-700 transition-all duration-200 group">
            <div className="w-10 h-10 rounded-lg bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 flex items-center justify-center mb-5 group-hover:scale-105 transition-transform duration-200">
              <Upload className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold font-display text-neutral-900 dark:text-white group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
              Multi-Format Doc Ingestion
            </h3>
            <p className="text-neutral-500 dark:text-neutral-400 text-sm mt-3 leading-relaxed">
              Upload PDF, DOCX, Markdown (.md), and TXT files up to {MAX_DOCUMENT_FILE_SIZE_LABEL} each. Files are parsed, chunked, and embedded in pgvector for semantic search.
            </p>
          </div>

          <div className="bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 p-6 shadow-sm hover:shadow-md hover:border-neutral-300 dark:hover:border-neutral-700 transition-all duration-200 group">
            <div className="w-10 h-10 rounded-lg bg-ai-50 dark:bg-ai-950/60 text-ai-600 dark:text-ai-400 flex items-center justify-center mb-5 group-hover:scale-105 transition-transform duration-200">
              <Globe className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold font-display text-neutral-900 dark:text-white group-hover:text-ai-600 dark:group-hover:text-ai-400 transition-colors">
              URL Web Ingestion
            </h3>
            <p className="text-neutral-500 dark:text-neutral-400 text-sm mt-3 leading-relaxed">
              Paste a public documentation or FAQ page URL to extract clean text, chunk the content, and index it into your knowledge base on demand.
            </p>
          </div>

          <div className="bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 p-6 shadow-sm hover:shadow-md hover:border-neutral-300 dark:hover:border-neutral-700 transition-all duration-200 group">
            <div className="w-10 h-10 rounded-lg bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 flex items-center justify-center mb-5 group-hover:scale-105 transition-transform duration-200">
              <Code className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold font-display text-neutral-900 dark:text-white group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
              One-Line Embed &amp; Domain Security
            </h3>
            <p className="text-neutral-500 dark:text-neutral-400 text-sm mt-3 leading-relaxed">
              Drop a lightweight async script tag onto any site using your widget ID. Restrict allowed domains (including wildcards), manage multiple widgets, and pause or resume anytime.
            </p>
          </div>

          <div className="bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 p-6 shadow-sm hover:shadow-md hover:border-neutral-300 dark:hover:border-neutral-700 transition-all duration-200 group">
            <div className="w-10 h-10 rounded-lg bg-ai-50 dark:bg-ai-950/60 text-ai-600 dark:text-ai-400 flex items-center justify-center mb-5 group-hover:scale-105 transition-transform duration-200">
              <Settings className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold font-display text-neutral-900 dark:text-white group-hover:text-ai-600 dark:group-hover:text-ai-400 transition-colors">
              Tailored Widget Controls
            </h3>
            <p className="text-neutral-500 dark:text-neutral-400 text-sm mt-3 leading-relaxed">
              Customize bot name, welcome message, placeholder text, primary color, light/dark theme, position, custom system prompt, document scope, and white-label badge removal on paid plans.
            </p>
          </div>

          <div className="bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 p-6 shadow-sm hover:shadow-md hover:border-neutral-300 dark:hover:border-neutral-700 transition-all duration-200 group">
            <div className="w-10 h-10 rounded-lg bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 flex items-center justify-center mb-5 group-hover:scale-105 transition-transform duration-200">
              <MessageSquareText className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold font-display text-neutral-900 dark:text-white group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
              Cited Answers &amp; Chat Inbox
            </h3>
            <p className="text-neutral-500 dark:text-neutral-400 text-sm mt-3 leading-relaxed">
              Responses include source citations from your documents. Browse every visitor conversation in a responsive inbox and inspect which sources were retrieved.
            </p>
          </div>

          <div className="bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 p-6 shadow-sm hover:shadow-md hover:border-neutral-300 dark:hover:border-neutral-700 transition-all duration-200 group">
            <div className="w-10 h-10 rounded-lg bg-ai-50 dark:bg-ai-950/60 text-ai-600 dark:text-ai-400 flex items-center justify-center mb-5 group-hover:scale-105 transition-transform duration-200">
              <BarChart3 className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold font-display text-neutral-900 dark:text-white group-hover:text-ai-600 dark:group-hover:text-ai-400 transition-colors">
              Teams, Security &amp; Live Insights
            </h3>
            <p className="text-neutral-500 dark:text-neutral-400 text-sm mt-3 leading-relaxed">
              Invite teammates with Owner, Admin, and Member roles, protect accounts with 2FA, isolate data via Supabase RLS, and track usage &amp; top-cited sources in real time.
            </p>
          </div>
        </div>
      </section>

      {/* INTERACTIVE "HOW IT WORKS" STEPPER */}
      <section
        id="how-it-works"
        className="bg-neutral-100/70 dark:bg-neutral-900/40 border-y border-neutral-200 dark:border-neutral-800 py-20 md:py-28 transition-colors duration-300"
      >
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <span className="text-xs font-bold text-neutral-500 dark:text-neutral-400 uppercase tracking-widest">
              How It Works
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold font-display text-neutral-950 dark:text-white mt-3">
              Up and Running in 3 Simple Steps
            </h2>
            <p className="text-neutral-600 dark:text-neutral-400 mt-3 text-sm sm:text-base">
              Go from raw documents to an embedded support widget in minutes.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-5 space-y-4">
              <button
                type="button"
                onClick={() => setActiveStep(1)}
                className={`w-full text-left p-5 rounded-xl border transition-all duration-200 ${
                  activeStep === 1
                    ? "bg-white dark:bg-neutral-900 border-brand-300 dark:border-brand-500 shadow-md"
                    : "bg-transparent border-transparent hover:bg-white/40 dark:hover:bg-neutral-800/40"
                }`}
              >
                <div className="flex items-start space-x-4">
                  <span
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                      activeStep === 1
                        ? "bg-brand-600 text-white"
                        : "bg-neutral-200 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400"
                    }`}
                  >
                    1
                  </span>
                  <div>
                    <h4 className="text-base font-bold text-neutral-900 dark:text-white leading-tight">
                      Upload Docs or Add a URL
                    </h4>
                    <p className="text-neutral-500 dark:text-neutral-400 text-xs mt-1.5 leading-relaxed">
                      Upload PDF, DOCX, MD, or TXT files — or paste a public docs URL. {siteConfig.name} chunks and embeds the content in pgvector automatically.
                    </p>
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveStep(2)}
                className={`w-full text-left p-5 rounded-xl border transition-all duration-200 ${
                  activeStep === 2
                    ? "bg-white dark:bg-neutral-900 border-brand-300 dark:border-brand-500 shadow-md"
                    : "bg-transparent border-transparent hover:bg-white/40 dark:hover:bg-neutral-800/40"
                }`}
              >
                <div className="flex items-start space-x-4">
                  <span
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                      activeStep === 2
                        ? "bg-brand-600 text-white"
                        : "bg-neutral-200 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400"
                    }`}
                  >
                    2
                  </span>
                  <div>
                    <h4 className="text-base font-bold text-neutral-900 dark:text-white leading-tight">
                      Configure Widget &amp; Guardrails
                    </h4>
                    <p className="text-neutral-500 dark:text-neutral-400 text-xs mt-1.5 leading-relaxed">
                      Set your bot name, greeting, primary color, theme, position, system prompt, document scope, and allowed domains.
                    </p>
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveStep(3)}
                className={`w-full text-left p-5 rounded-xl border transition-all duration-200 ${
                  activeStep === 3
                    ? "bg-white dark:bg-neutral-900 border-brand-300 dark:border-brand-500 shadow-md"
                    : "bg-transparent border-transparent hover:bg-white/40 dark:hover:bg-neutral-800/40"
                }`}
              >
                <div className="flex items-start space-x-4">
                  <span
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                      activeStep === 3
                        ? "bg-brand-600 text-white"
                        : "bg-neutral-200 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400"
                    }`}
                  >
                    3
                  </span>
                  <div>
                    <h4 className="text-base font-bold text-neutral-900 dark:text-white leading-tight">
                      Paste One Script Tag &amp; Go Live
                    </h4>
                    <p className="text-neutral-500 dark:text-neutral-400 text-xs mt-1.5 leading-relaxed">
                      Copy the async snippet from your widget settings and add it to your website HTML, CMS, or docs site.
                    </p>
                  </div>
                </div>
              </button>
            </div>

            <div className="lg:col-span-7 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-6 shadow-lg min-h-[300px] flex flex-col justify-center">
              {activeStep === 1 && (
                <div className="space-y-4 animate-in fade-in zoom-in-95 duration-200">
                  <div className="flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 pb-3">
                    <span className="text-xs font-bold text-neutral-800 dark:text-neutral-200 flex items-center">
                      <Upload className="w-3.5 h-3.5 mr-2 text-brand-600 dark:text-brand-400" />
                      Document Source Console
                    </span>
                    <span className="text-[10px] bg-neutral-100 dark:bg-neutral-800 text-neutral-500 dark:text-neutral-400 px-2 py-0.5 rounded-full font-medium">
                      pgvector Indexing
                    </span>
                  </div>
                  <div className="border-2 border-dashed border-neutral-200 dark:border-neutral-800 rounded-lg p-8 text-center bg-neutral-50/50 dark:bg-neutral-950/50">
                    <Upload className="w-8 h-8 text-neutral-400 mx-auto mb-3" />
                    <p className="text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                      Drag and drop your PDF, DOCX, MD, or TXT files
                    </p>
                    <p className="text-[10px] text-neutral-400 mt-1">
                      Max file size: {MAX_DOCUMENT_FILE_SIZE_LABEL} per file (Free Trial: {freeDocsLimit} documents)
                    </p>
                  </div>
                  <div className="flex items-center space-x-2 text-[11px] text-neutral-500 dark:text-neutral-400">
                    <span className="font-semibold text-neutral-700 dark:text-neutral-300 whitespace-nowrap">
                      Or ingest a URL:
                    </span>
                    <input
                      type="text"
                      placeholder="https://docs.yourbrand.com/faq"
                      disabled
                      className="flex-1 bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded px-2 py-1 text-[10px] text-neutral-400"
                    />
                    <button
                      type="button"
                      className="bg-brand-600 text-white rounded px-2.5 py-1 text-[10px] font-medium shrink-0"
                      disabled
                    >
                      Ingest URL
                    </button>
                  </div>
                </div>
              )}

              {activeStep === 2 && (
                <div className="space-y-4 animate-in fade-in zoom-in-95 duration-200">
                  <div className="flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 pb-3">
                    <span className="text-xs font-bold text-neutral-800 dark:text-neutral-200 flex items-center">
                      <Sliders className="w-3.5 h-3.5 mr-2 text-brand-600 dark:text-brand-400" />
                      Widget Settings
                    </span>
                    <span className="text-[10px] bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-100 dark:border-emerald-800 px-2 py-0.5 rounded-full font-medium">
                      Live Preview
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div className="space-y-3">
                      <div>
                        <label className="block text-[11px] font-bold text-neutral-500 dark:text-neutral-400 uppercase tracking-wide mb-1.5">
                          Primary Color
                        </label>
                        <div className="flex items-center space-x-2">
                          <span className="w-5 h-5 rounded-full bg-indigo-600 ring-2 ring-offset-2 ring-indigo-400 dark:ring-offset-neutral-900" />
                          <span className="w-5 h-5 rounded-full bg-violet-600 border border-neutral-300 dark:border-neutral-700" />
                          <span className="w-5 h-5 rounded-full bg-blue-600 border border-neutral-300 dark:border-neutral-700" />
                          <span className="w-5 h-5 rounded-full bg-emerald-600 border border-neutral-300 dark:border-neutral-700" />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[11px] font-bold text-neutral-500 dark:text-neutral-400 uppercase tracking-wide mb-1">
                            Theme
                          </label>
                          <div className="rounded border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-950 px-2 py-1.5 text-[10px] text-neutral-700 dark:text-neutral-300">
                            Light / Dark
                          </div>
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-neutral-500 dark:text-neutral-400 uppercase tracking-wide mb-1">
                            Position
                          </label>
                          <div className="rounded border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-950 px-2 py-1.5 text-[10px] text-neutral-700 dark:text-neutral-300">
                            Bottom Right
                          </div>
                        </div>
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-neutral-500 dark:text-neutral-400 uppercase tracking-wide mb-1">
                          Allowed Domains
                        </label>
                        <div className="rounded border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-950 px-2 py-1.5 text-[10px] text-neutral-600 dark:text-neutral-300 font-mono">
                          docs.yourbrand.com, *.yourbrand.com
                        </div>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="block text-[11px] font-bold text-neutral-500 dark:text-neutral-400 uppercase tracking-wide mb-1">
                        System Prompt Guardrails
                      </label>
                      <textarea
                        disabled
                        readOnly
                        className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded p-2.5 text-[10px] leading-relaxed text-neutral-500 dark:text-neutral-400 resize-none h-28"
                        value="You are a helpful support assistant for our documentation. Answer clearly using only the retrieved sources, and let visitors know when a topic is not covered."
                      />
                    </div>
                  </div>
                </div>
              )}

              {activeStep === 3 && (
                <div className="space-y-4 animate-in fade-in zoom-in-95 duration-200">
                  <div className="flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 pb-3">
                    <span className="text-xs font-bold text-neutral-800 dark:text-neutral-200 flex items-center">
                      <Code className="w-3.5 h-3.5 mr-2 text-brand-600 dark:text-brand-400" />
                      Embed Snippet
                    </span>
                    <span className="text-[10px] text-neutral-400">
                      Async Script Tag
                    </span>
                  </div>
                  <p className="text-neutral-500 dark:text-neutral-400 text-xs">
                    Paste this single line right before your closing <code className="font-mono text-[11px]">&lt;/body&gt;</code> tag.
                  </p>
                  <div className="bg-neutral-950 rounded-lg p-4 font-mono text-[11px] leading-relaxed text-neutral-200 border border-neutral-800 overflow-x-auto">
                    <code>{embedSnippet}</code>
                  </div>
                  <div className="flex justify-end">
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleCopySnippet}
                      className="bg-brand-600 hover:bg-brand-700 text-white text-xs px-3 h-8 flex items-center space-x-1.5"
                    >
                      {copiedSnippet ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy Embed Code</span>
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* DEPLOYMENT MODES: CLOUD SAAS VS SELF-HOSTED */}
      <section
        id="deployment-modes"
        className="py-20 md:py-28 max-w-7xl mx-auto px-6"
      >
        <div className="text-center max-w-3xl mx-auto mb-16">
          <span className="text-xs font-bold text-brand-600 dark:text-brand-400 uppercase tracking-widest bg-brand-50 dark:bg-brand-950/60 border border-brand-100 dark:border-brand-800 px-3 py-1 rounded-full">
            Two Ways to Run {siteConfig.name}
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold font-display text-neutral-950 dark:text-white mt-4 tracking-tight">
            Managed Cloud or Self-Hosted Privacy
          </h2>
          <p className="text-neutral-600 dark:text-neutral-400 mt-4 text-base sm:text-lg">
            One open-source codebase built for both speed and control. Pick the mode that fits your team.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
          {/* Cloud SaaS Card */}
          <div className="bg-white dark:bg-neutral-900 rounded-2xl border-2 border-brand-500/80 shadow-lg p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-3 mb-5">
                <div className="w-11 h-11 rounded-xl bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 flex items-center justify-center">
                  <Cloud className="w-6 h-6" />
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-brand-600 text-white">
                  Instant Setup
                </span>
              </div>
              <h3 className="text-2xl font-bold font-display text-neutral-950 dark:text-white">
                Cloud SaaS
              </h3>
              <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-2 leading-relaxed">
                Don&apos;t want to manage servers, Supabase, or API keys? Simply sign up, upload your docs, and launch chat widgets for your website in minutes.
              </p>
              <ul className="mt-6 space-y-3 text-sm text-neutral-700 dark:text-neutral-300">
                {[
                  "Zero infrastructure, setup, or maintenance",
                  "Instant workspace & embeddable widget creation",
                  "Managed updates, team invitations & FastSpring billing",
                  "Multi-tenant isolation with RLS, 2FA & domain allowlists",
                  "Free Trial plan — no credit card required",
                ].map((item) => (
                  <li key={item} className="flex items-start">
                    <Check className="w-4 h-4 text-brand-600 dark:text-brand-400 shrink-0 mr-2.5 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8 flex flex-col sm:flex-row gap-3">
              <Link href="/signup" className="flex-1">
                <Button className="w-full bg-brand-600 hover:bg-brand-700 text-white font-semibold">
                  Get Started Free
                  <ArrowRight className="w-4 h-4 ml-1.5" />
                </Button>
              </Link>
              <a href="#pricing" className="sm:w-auto">
                <Button variant="outline" className="w-full font-semibold">
                  See Plans
                </Button>
              </a>
            </div>
          </div>

          {/* Self-Hosted Card */}
          <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 shadow-sm p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-3 mb-5">
                <div className="w-11 h-11 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 flex items-center justify-center">
                  <Server className="w-6 h-6" />
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 border border-neutral-200 dark:border-neutral-700">
                  Open Source
                </span>
              </div>
              <h3 className="text-2xl font-bold font-display text-neutral-950 dark:text-white">
                Self-Hosted
              </h3>
              <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-2 leading-relaxed">
                Need strict privacy and full ownership of your data? Deploy {siteConfig.name} on your own servers and Supabase project using <code className="text-xs px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 font-mono">self_hosted</code> mode.
              </p>
              <ul className="mt-6 space-y-3 text-sm text-neutral-700 dark:text-neutral-300">
                {[
                  "Keep all documents, embeddings & chats in your own infrastructure",
                  "Unlimited quotas and all features unlocked automatically",
                  "No billing setup, marketing site, or subscription required",
                  "Full source code inspection & white-label customization",
                  "Bring your own Gemini or Hugging Face API keys",
                ].map((item) => (
                  <li key={item} className="flex items-start">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mr-2.5 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8 flex flex-col sm:flex-row gap-3">
              {siteConfig.links.github && (
                <a
                  href={siteConfig.links.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1"
                >
                  <Button
                    variant="outline"
                    className="w-full font-semibold flex items-center justify-center gap-2 border-neutral-300 dark:border-neutral-700"
                  >
                    <GitHubIcon className="w-4 h-4" />
                    <span>View GitHub Repo</span>
                    <ExternalLink className="w-3.5 h-3.5 opacity-60" />
                  </Button>
                </a>
              )}
              {siteConfig.links.contact && (
                <a
                  href={siteConfig.links.contact}
                  target={siteConfig.links.contact.startsWith("mailto:") ? undefined : "_blank"}
                  rel={siteConfig.links.contact.startsWith("mailto:") ? undefined : "noopener noreferrer"}
                  className="sm:w-auto"
                >
                  <Button className="w-full bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200 text-white font-semibold">
                    Hire Us to Self-Host
                  </Button>
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Managed Self-Hosting Service Callout */}
        {siteConfig.links.contact && (
          <div className="mt-8 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/60 p-6 sm:p-8 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-lg bg-brand-100 dark:bg-brand-950/70 text-brand-700 dark:text-brand-300 flex items-center justify-center shrink-0 mt-0.5">
                <Users className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h4 className="text-base font-bold font-display text-neutral-950 dark:text-white">
                  Want Self-Hosted Privacy Without the DevOps?
                </h4>
                <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed max-w-2xl">
                  {siteConfig.company.name || siteConfig.name} provides a dedicated self-hosting setup service — we deploy, configure, and hand over a private {siteConfig.name} instance tailored to your infrastructure and branding.
                </p>
              </div>
            </div>
            <a
              href={siteConfig.links.contact}
              target={siteConfig.links.contact.startsWith("mailto:") ? undefined : "_blank"}
              rel={siteConfig.links.contact.startsWith("mailto:") ? undefined : "noopener noreferrer"}
              className="shrink-0"
            >
              <Button variant="outline" className="w-full md:w-auto font-semibold border-neutral-300 dark:border-neutral-700">
                Request Self-Hosting Service
                <ArrowRight className="w-4 h-4 ml-1.5" />
              </Button>
            </a>
          </div>
        )}
      </section>

      {/* PRICING PREVIEW */}
      <section
        id="pricing"
        className="bg-neutral-100/60 dark:bg-neutral-900/30 border-t border-neutral-200 dark:border-neutral-800 py-20 md:py-28"
      >
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <span className="text-xs font-bold text-brand-600 dark:text-brand-400 uppercase tracking-widest bg-brand-50 dark:bg-brand-950/60 border border-brand-100 dark:border-brand-800 px-3 py-1 rounded-full">
              Cloud SaaS Pricing
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold font-display text-neutral-950 dark:text-white mt-4 tracking-tight">
              Flexible Plans for Teams of All Sizes
            </h2>
            <p className="text-neutral-600 dark:text-neutral-400 mt-4 text-sm sm:text-base">
              Start free with no credit card required. Upgrade or manage your subscription anytime via FastSpring.
            </p>

            <div className="mt-8 inline-flex items-center space-x-3 bg-neutral-200/80 dark:bg-neutral-800/80 p-1 rounded-full border border-neutral-300 dark:border-neutral-700">
              <button
                type="button"
                onClick={() => setIsYearly(false)}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
                  !isYearly
                    ? "bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white shadow-sm"
                    : "text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200"
                }`}
              >
                Monthly Billing
              </button>
              <button
                type="button"
                onClick={() => setIsYearly(true)}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all relative ${
                  isYearly
                    ? "bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white shadow-sm"
                    : "text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200"
                }`}
              >
                <span>Yearly Billing</span>
                <span className="absolute -top-4 -right-10 bg-brand-600 text-white text-[8px] font-bold px-2 py-0.5 rounded-full shadow whitespace-nowrap">
                  2 Months Free
                </span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
            {plans.map((plan) => {
              const displayPrice = isYearly
                ? plan.priceYearlyMonthly
                : plan.priceMonthly;
              return (
                <div
                  key={plan.id}
                  className={`bg-white dark:bg-neutral-900 rounded-xl border relative flex flex-col justify-between transition-all duration-300 overflow-hidden ${
                    plan.popular
                      ? "border-brand-500 dark:border-brand-500 shadow-lg ring-1 ring-brand-500 z-10"
                      : "border-neutral-200 dark:border-neutral-800 shadow-sm hover:shadow-md hover:border-neutral-300 dark:hover:border-neutral-700"
                  }`}
                >
                  {plan.badge && (
                    <div className="absolute top-0 right-0 bg-brand-500 text-white text-[10px] font-bold tracking-wider px-3.5 py-1 rounded-bl-lg uppercase">
                      {plan.badge}
                    </div>
                  )}

                  <div className="p-6 flex-1">
                    <h3 className="text-xl font-bold font-display text-neutral-950 dark:text-white">
                      {plan.name}
                    </h3>
                    <p className="text-neutral-500 dark:text-neutral-400 text-xs mt-2 leading-relaxed min-h-[36px]">
                      {plan.description}
                    </p>

                    <div className="mt-6 flex items-baseline text-neutral-900 dark:text-white">
                      <span className="text-3xl font-extrabold font-display tracking-tight">
                        ${displayPrice.toFixed(displayPrice % 1 === 0 ? 0 : 2)}
                      </span>
                      <span className="text-neutral-500 dark:text-neutral-400 text-xs font-medium ml-1.5">
                        / month
                      </span>
                    </div>
                    {isYearly && plan.yearlySavings > 0 && (
                      <span className="text-[10px] text-brand-600 dark:text-brand-400 font-semibold block mt-1">
                        Billed ${plan.priceYearlyTotal.toLocaleString()}/yr (save $
                        {plan.yearlySavings.toLocaleString()}/yr)
                      </span>
                    )}

                    <hr className="border-neutral-200 dark:border-neutral-800 my-6" />

                    <ul className="space-y-3.5">
                      {plan.features.map((feature, fidx) => (
                        <li
                          key={fidx}
                          className="flex items-start text-xs text-neutral-600 dark:text-neutral-300"
                        >
                          <Check className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400 shrink-0 mr-2.5 mt-0.5" />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-6 bg-neutral-50 dark:bg-neutral-950 border-t border-neutral-100 dark:border-neutral-800">
                    <Link href={plan.href} className="block w-full">
                      <Button
                        className={`w-full justify-center font-semibold transition-all ${
                          plan.popular
                            ? "bg-brand-600 hover:bg-brand-700 text-white shadow-md shadow-brand-500/20"
                            : "bg-white dark:bg-neutral-900 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-800 dark:text-neutral-200 border border-neutral-300 dark:border-neutral-700"
                        }`}
                      >
                        {plan.cta}
                      </Button>
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* FAQ SECTION */}
      <section
        id="faq"
        className="bg-white dark:bg-neutral-950 border-t border-neutral-200 dark:border-neutral-800 py-20 md:py-28 transition-colors duration-300"
      >
        <div className="max-w-4xl mx-auto px-6">
          <div className="text-center mb-16">
            <span className="text-xs font-bold text-neutral-500 dark:text-neutral-400 uppercase tracking-widest">
              Frequently Asked Questions
            </span>
            <h2 className="text-3xl font-bold font-display text-neutral-950 dark:text-white mt-3 tracking-tight">
              Have Questions? We Have Answers.
            </h2>
            <p className="text-neutral-500 dark:text-neutral-400 mt-3 text-sm">
              Need help deciding between Cloud SaaS and Self-Hosted?{" "}
              {siteConfig.links.contact ? (
                <a
                  href={siteConfig.links.contact}
                  target={
                    siteConfig.links.contact.startsWith("mailto:")
                      ? undefined
                      : "_blank"
                  }
                  rel={
                    siteConfig.links.contact.startsWith("mailto:")
                      ? undefined
                      : "noopener noreferrer"
                  }
                  className="text-brand-600 dark:text-brand-400 hover:underline font-medium"
                >
                  Contact our team
                </a>
              ) : (
                "Reach out to our team"
              )}
              .
            </p>
          </div>

          <div className="border border-neutral-200 dark:border-neutral-800 rounded-xl divide-y divide-neutral-200 dark:divide-neutral-800 overflow-hidden shadow-sm bg-white dark:bg-neutral-900">
            {faqs.map((faq, index) => {
              const isOpen = openFaqIndex === index;
              return (
                <div
                  key={index}
                  className="transition-colors duration-200 hover:bg-neutral-50/50 dark:hover:bg-neutral-800/40"
                >
                  <button
                    type="button"
                    onClick={() => toggleFaq(index)}
                    className="w-full flex items-center justify-between text-left p-5 text-sm font-bold text-neutral-900 dark:text-white focus:outline-none"
                    aria-expanded={isOpen}
                  >
                    <span>{faq.question}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-neutral-400 transition-transform duration-200 shrink-0 ml-4 ${
                        isOpen
                          ? "rotate-180 text-brand-600 dark:text-brand-400"
                          : ""
                      }`}
                    />
                  </button>
                  <div
                    className={`overflow-hidden transition-all duration-300 ${
                      isOpen ? "max-h-[320px]" : "max-h-0"
                    }`}
                  >
                    <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-300 p-5 pt-0 border-t border-neutral-100/50 dark:border-neutral-800/50">
                      {faq.answer}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* HIGH-CONTRAST CALL TO ACTION (CTA) */}
      <section className="bg-neutral-950 text-white py-20 md:py-28 relative overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-brand-500/10 rounded-full blur-[100px] pointer-events-none" />

        <div className="max-w-4xl mx-auto px-6 text-center relative z-10 space-y-6">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold font-display tracking-tight max-w-2xl mx-auto leading-tight">
            Launch Your AI Support Widget Today
          </h2>
          <p className="text-neutral-400 text-sm sm:text-base max-w-xl mx-auto leading-relaxed">
            Sign up on Cloud SaaS for instant setup, or grab the open-source code on GitHub to self-host on your own terms.
          </p>
          <div className="pt-4 flex flex-col sm:flex-row gap-3.5 justify-center">
            <Link href="/signup" className="w-full sm:w-auto">
              <Button
                size="lg"
                className="w-full bg-brand-600 hover:bg-brand-700 text-white font-semibold shadow-lg shadow-brand-600/30"
              >
                Get Started Free
              </Button>
            </Link>
            <Link href="/pricing" className="w-full sm:w-auto">
              <Button
                size="lg"
                variant="outline"
                className="w-full border-neutral-800 text-white bg-transparent hover:bg-neutral-900 hover:border-neutral-700"
              >
                Compare Plan Details
              </Button>
            </Link>
            {siteConfig.links.github && (
              <a
                href={siteConfig.links.github}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto"
              >
                <Button
                  size="lg"
                  variant="outline"
                  className="w-full border-neutral-800 text-neutral-200 bg-transparent hover:bg-neutral-900 hover:border-neutral-700 flex items-center justify-center gap-2"
                >
                  <GitHubIcon className="w-4 h-4" />
                  <span>GitHub</span>
                </Button>
              </a>
            )}
          </div>
          <div className="pt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-neutral-500">
            <span className="flex items-center">
              <Check className="w-3.5 h-3.5 text-brand-500 mr-1.5" />
              Free plan, no credit card required
            </span>
            <span className="flex items-center">
              <Lock className="w-3.5 h-3.5 text-brand-500 mr-1.5" />
              Workspace isolation with Supabase RLS
            </span>
          </div>
        </div>
      </section>
    </>
  );
}
