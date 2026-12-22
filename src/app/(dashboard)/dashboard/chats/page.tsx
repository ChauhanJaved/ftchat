"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  Bot,
  Clock,
  FileText,
  Inbox,
  MessageSquare,
  Search,
  User,
  X,
} from "lucide-react";
import { createBrowserSupabaseClient } from "@/utils/supabase/client";
import { ChatHistorySkeleton } from "@/components/ui/page-loader";
import { cn } from "@/lib/utils";

interface ChatSource {
  document_id: string;
  document_name?: string;
}

interface ChatMessage {
  id: string;
  senderType: string;
  content: string;
  tokens: number;
  sources: ChatSource[];
  timestamp: string;
}

interface ChatSession {
  id: string;
  createdAt: string;
  topic: string | null;
  sentiment: string;
  widgetName: string | null;
  messages: ChatMessage[];
}

type SentimentFilter = "all" | "positive" | "neutral" | "negative";

const SENTIMENT_FILTERS: { value: SentimentFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "positive", label: "Positive" },
  { value: "neutral", label: "Neutral" },
  { value: "negative", label: "Negative" },
];

const SENTIMENT_BADGE_STYLES: Record<string, string> = {
  positive:
    "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800",
  negative:
    "bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-800",
};

const DEFAULT_SENTIMENT_STYLE =
  "bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 border border-neutral-200 dark:border-neutral-700";

const SENTIMENT_DOT_STYLES: Record<string, string> = {
  positive: "bg-emerald-500",
  negative: "bg-rose-500",
};

const DEFAULT_SENTIMENT_DOT = "bg-neutral-400 dark:bg-neutral-500";

function normalizeSentiment(sentiment: string | null | undefined): string {
  const normalized = (sentiment || "neutral").trim().toLowerCase();
  return normalized || "neutral";
}

function formatCompactTimestamp(dateString: string): string {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "—";

  const now = new Date();
  const isToday =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  if (isToday) {
    return new Intl.DateTimeFormat(undefined, {
      hour: "numeric",
      minute: "2-digit",
    }).format(date);
  }

  const sameYear = date.getFullYear() === now.getFullYear();
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    ...(sameYear ? {} : { year: "numeric" }),
  }).format(date);
}

function formatFullTimestamp(dateString: string): string {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function formatMessageTime(dateString: string): string {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function SentimentBadge({ sentiment }: { sentiment: string }) {
  const normalized = normalizeSentiment(sentiment);
  const label = normalized.charAt(0).toUpperCase() + normalized.slice(1);
  const style = SENTIMENT_BADGE_STYLES[normalized] ?? DEFAULT_SENTIMENT_STYLE;
  const dot = SENTIMENT_DOT_STYLES[normalized] ?? DEFAULT_SENTIMENT_DOT;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium whitespace-nowrap shrink-0",
        style
      )}
    >
      <span className={cn("w-1.5 h-1.5 rounded-full shrink-0", dot)} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export default function ChatHistoryPage() {
  const [chats, setChats] = useState<ChatSession[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mobileShowThread, setMobileShowThread] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [sentimentFilter, setSentimentFilter] = useState<SentimentFilter>("all");
  const threadScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadChatHistory() {
      const supabase = createBrowserSupabaseClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        throw new Error("User not authenticated");
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("organization_id")
        .eq("id", user.id)
        .single();

      if (profileError) throw profileError;
      if (!profile) {
        throw new Error("Profile not found");
      }

      const { data: sessions, error: sessionsError } = await supabase
        .from("chat_sessions")
        .select(`
          id,
          created_at,
          topic,
          sentiment,
          widgets ( name ),
          chat_messages (
            id,
            sender_type,
            content,
            tokens_used,
            sources,
            created_at
          )
        `)
        .eq("organization_id", profile.organization_id)
        .order("created_at", { ascending: false });

      if (sessionsError) throw sessionsError;

      type RawChatMessage = {
        id: string;
        sender_type: string;
        content: string;
        tokens_used: number;
        sources: string | ChatSource[] | null;
        created_at: string;
      };

      type RawChatSession = {
        id: string;
        created_at: string;
        topic: string | null;
        sentiment: string;
        widgets: { name: string } | { name: string }[] | null;
        chat_messages: RawChatMessage[];
      };

      const parseSources = (raw: RawChatMessage["sources"]): ChatSource[] => {
        if (Array.isArray(raw)) return raw;
        if (typeof raw === "string" && raw.trim()) {
          try {
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed : [];
          } catch {
            return [];
          }
        }
        return [];
      };

      return ((sessions || []) as unknown as RawChatSession[]).map((session) => {
        const widgetObj = Array.isArray(session.widgets)
          ? session.widgets[0]
          : session.widgets;
        const sortedMessages = [...(session.chat_messages || [])].sort(
          (a, b) =>
            new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
        );

        return {
          id: session.id,
          createdAt: session.created_at,
          topic: session.topic,
          sentiment: normalizeSentiment(session.sentiment),
          widgetName: widgetObj?.name || null,
          messages: sortedMessages.map((msg) => ({
            id: msg.id,
            senderType: msg.sender_type,
            content: msg.content,
            tokens: msg.tokens_used || 0,
            sources: parseSources(msg.sources),
            timestamp: msg.created_at,
          })),
        };
      });
    }

    loadChatHistory()
      .then((formatted) => {
        if (!cancelled) {
          setChats(formatted);
          const requestedSessionId =
            typeof window !== "undefined"
              ? new URLSearchParams(window.location.search).get("session")
              : null;
          const matchingRequested = requestedSessionId
            ? formatted.find((c) => c.id === requestedSessionId)
            : null;
          if (matchingRequested) {
            setSelectedId(matchingRequested.id);
            setMobileShowThread(true);
          } else {
            setSelectedId((prev) => prev ?? formatted[0]?.id ?? null);
          }
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "An unknown error occurred");
          console.error("Failed to fetch chat history:", err);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const totalMessages = useMemo(
    () => chats.reduce((sum, chat) => sum + chat.messages.length, 0),
    [chats]
  );

  const filteredChats = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return chats.filter((chat) => {
      if (sentimentFilter !== "all" && normalizeSentiment(chat.sentiment) !== sentimentFilter) {
        return false;
      }
      if (!query) return true;
      const topicMatch = (chat.topic || "Untitled Chat").toLowerCase().includes(query);
      const widgetMatch = (chat.widgetName || "").toLowerCase().includes(query);
      const messageMatch = chat.messages.some((m) =>
        m.content.toLowerCase().includes(query)
      );
      return topicMatch || widgetMatch || messageMatch;
    });
  }, [chats, searchQuery, sentimentFilter]);

  const activeChat = useMemo(() => {
    if (selectedId) {
      const match = filteredChats.find((chat) => chat.id === selectedId);
      if (match) return match;
    }
    return filteredChats[0] ?? null;
  }, [filteredChats, selectedId]);

  const activeChatTotalTokens = useMemo(() => {
    if (!activeChat) return 0;
    return activeChat.messages.reduce((sum, msg) => sum + (msg.tokens || 0), 0);
  }, [activeChat]);

  useEffect(() => {
    if (threadScrollRef.current) {
      threadScrollRef.current.scrollTop = 0;
    }
  }, [activeChat?.id]);

  const hasActiveFilters = searchQuery.trim().length > 0 || sentimentFilter !== "all";

  const handleSelectChat = (chatId: string) => {
    setSelectedId(chatId);
    setMobileShowThread(true);
  };

  const handleClearFilters = () => {
    setSearchQuery("");
    setSentimentFilter("all");
  };

  if (loading) {
    return <ChatHistorySkeleton />;
  }

  if (error) {
    return (
      <div className="w-full max-w-6xl mx-auto min-w-0">
        <div
          role="alert"
          className="flex items-start gap-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 border-l-4 border-l-rose-500 text-rose-700 dark:text-rose-300 p-4 rounded-lg text-sm"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <p className="min-w-0 break-words">{error}</p>
        </div>
      </div>
    );
  }

  if (chats.length === 0) {
    return (
      <div className="w-full max-w-6xl mx-auto min-w-0 space-y-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold font-display text-neutral-900 dark:text-white">
            Chat History
          </h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">
            Review visitor conversations and inspect retrieved sources.
          </p>
        </div>
        <div className="flex min-h-[40vh] items-center justify-center rounded-xl border border-dashed border-neutral-300 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-6 py-12">
          <div className="text-center max-w-sm space-y-2.5">
            <div className="w-11 h-11 rounded-full bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 flex items-center justify-center mx-auto">
              <Inbox className="w-5 h-5" />
            </div>
            <p className="text-neutral-900 dark:text-white font-semibold">
              No chat history yet
            </p>
            <p className="text-sm text-neutral-500 dark:text-neutral-400">
              Once visitors start chatting with your embedded widgets, conversations will appear here.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-6xl mx-auto min-w-0 flex flex-col gap-3 sm:gap-4 h-[calc(100dvh-10rem-env(safe-area-inset-bottom))] sm:h-[calc(100dvh-10.5rem-env(safe-area-inset-bottom))] md:h-[calc(100dvh-7rem)] lg:h-[calc(100dvh-8rem)] min-h-[26rem]">
      {/* Page Header (hidden on mobile/tablet drill-down thread view to maximize reading space) */}
      <div
        className={cn(
          "flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between shrink-0 min-w-0",
          mobileShowThread && "hidden lg:flex"
        )}
      >
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold font-display text-neutral-900 dark:text-white leading-tight">
            Chat History
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 mt-0.5 hidden sm:block">
            Browse sessions on the left and inspect the full conversation thread.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 shrink-0">
          <span className="font-medium text-neutral-700 dark:text-neutral-300">
            {chats.length} {chats.length === 1 ? "conversation" : "conversations"}
          </span>
          <span aria-hidden="true" className="text-neutral-300 dark:text-neutral-700">
            •
          </span>
          <span>
            {totalMessages} {totalMessages === 1 ? "message" : "messages"}
          </span>
        </div>
      </div>

      {/* Master-Detail Split Inbox Container */}
      <div className="flex-1 min-h-0 min-w-0 flex rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-sm overflow-hidden">
        {/* Left Pane: Session List */}
        <section
          aria-label="Conversations"
          className={cn(
            "flex flex-col min-h-0 min-w-0 w-full lg:w-[270px] xl:w-[320px] 2xl:w-[350px] lg:shrink-0 lg:border-r border-neutral-200 dark:border-neutral-800",
            mobileShowThread ? "hidden lg:flex" : "flex"
          )}
        >
          {/* Search & Sentiment Filter Controls */}
          <div className="p-3 border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-950/60 space-y-2.5 shrink-0">
            <div className="relative">
              <Search
                className="w-4 h-4 text-neutral-400 dark:text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search topics or messages..."
                aria-label="Search conversations"
                className="w-full h-9 pl-9 pr-8 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div
              role="group"
              aria-label="Filter by sentiment"
              className="flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {SENTIMENT_FILTERS.map((filter) => {
                const isSelected = sentimentFilter === filter.value;
                return (
                  <button
                    key={filter.value}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setSentimentFilter(filter.value)}
                    className={cn(
                      "px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500/30",
                      isSelected
                        ? "bg-brand-600 text-white shadow-xs"
                        : "bg-white dark:bg-neutral-900 text-neutral-600 dark:text-neutral-400 border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-white"
                    )}
                  >
                    {filter.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Scrollable Session List */}
          <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-neutral-200/80 dark:divide-neutral-800/80">
            {filteredChats.length === 0 ? (
              <div className="flex flex-col items-center justify-center text-center px-5 py-10 space-y-2.5">
                <MessageSquare className="w-6 h-6 text-neutral-300 dark:text-neutral-600" />
                <p className="text-sm font-medium text-neutral-700 dark:text-neutral-300">
                  No matching conversations
                </p>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Try a different search term or reset your filters.
                </p>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleClearFilters}
                    className="mt-1 px-3 py-1.5 rounded-lg text-xs font-medium text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-950/60 hover:bg-brand-100 dark:hover:bg-brand-900/60 transition-colors"
                  >
                    Clear filters
                  </button>
                )}
              </div>
            ) : (
              filteredChats.map((chat) => {
                const isActive = activeChat?.id === chat.id;
                const lastMessage = chat.messages[chat.messages.length - 1];
                const lastTimestamp = lastMessage?.timestamp || chat.createdAt;
                const previewText = lastMessage?.content || "No messages yet";
                const sentimentDot =
                  SENTIMENT_DOT_STYLES[normalizeSentiment(chat.sentiment)] ??
                  DEFAULT_SENTIMENT_DOT;

                return (
                  <button
                    key={chat.id}
                    type="button"
                    onClick={() => handleSelectChat(chat.id)}
                    aria-current={isActive ? "true" : undefined}
                    className={cn(
                      "w-full text-left px-3.5 py-3 transition-colors border-l-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-500",
                      isActive
                        ? "bg-brand-50/80 dark:bg-brand-950/40 border-l-brand-600"
                        : "bg-transparent border-l-transparent hover:bg-neutral-50 dark:hover:bg-neutral-800/50"
                    )}
                  >
                    <div className="flex items-start justify-between gap-2 min-w-0">
                      <h3
                        className={cn(
                          "text-sm font-semibold truncate min-w-0",
                          isActive
                            ? "text-brand-900 dark:text-brand-100"
                            : "text-neutral-900 dark:text-white"
                        )}
                      >
                        {chat.topic || "Untitled Chat"}
                      </h3>
                      <span
                        title={formatFullTimestamp(lastTimestamp)}
                        className="text-[11px] text-neutral-500 dark:text-neutral-400 whitespace-nowrap shrink-0 pt-0.5"
                      >
                        {formatCompactTimestamp(lastTimestamp)}
                      </span>
                    </div>

                    <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400 line-clamp-2 break-words [overflow-wrap:anywhere]">
                      {previewText}
                    </p>

                    <div className="mt-2 flex flex-wrap items-center gap-1.5 min-w-0">
                      {chat.widgetName && (
                        <span className="max-w-[140px] truncate px-2 py-0.5 rounded-full text-[10px] font-medium bg-brand-50 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300 border border-brand-200/80 dark:border-brand-800/80">
                          {chat.widgetName}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 capitalize whitespace-nowrap shrink-0">
                        <span className={cn("w-1.5 h-1.5 rounded-full", sentimentDot)} aria-hidden="true" />
                        {chat.sentiment}
                      </span>
                      <span className="ml-auto text-[10px] text-neutral-400 dark:text-neutral-500 whitespace-nowrap shrink-0">
                        {chat.messages.length} {chat.messages.length === 1 ? "msg" : "msgs"}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </section>

        {/* Right Pane: Active Chat Thread */}
        <section
          aria-label="Conversation thread"
          className={cn(
            "flex-1 min-w-0 min-h-0 flex-col bg-neutral-50/40 dark:bg-neutral-950/30",
            mobileShowThread ? "flex" : "hidden lg:flex"
          )}
        >
          {!activeChat ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8 space-y-2.5">
              <div className="w-11 h-11 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-400 dark:text-neutral-500 flex items-center justify-center">
                <MessageSquare className="w-5 h-5" />
              </div>
              <p className="text-sm font-semibold text-neutral-900 dark:text-white">
                {hasActiveFilters ? "No matching conversation" : "Select a conversation"}
              </p>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 max-w-xs">
                {hasActiveFilters
                  ? "Adjust your search or sentiment filter to view matching chat threads."
                  : "Choose a chat session from the list to read its messages and sources."}
              </p>
            </div>
          ) : (
            <>
              {/* Thread Header */}
              <div className="px-3.5 py-3 sm:px-5 sm:py-3.5 border-b border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shrink-0 min-w-0 space-y-2">
                <div className="flex items-start gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => setMobileShowThread(false)}
                    aria-label="Back to conversations"
                    className="lg:hidden inline-flex items-center justify-center w-9 h-9 -ml-1.5 rounded-lg text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors shrink-0 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </button>
                  <div className="min-w-0 flex-1">
                    <h2 className="text-sm sm:text-base font-semibold font-display text-neutral-900 dark:text-white break-words leading-snug">
                      {activeChat.topic || "Untitled Chat"}
                    </h2>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-xs text-neutral-500 dark:text-neutral-400">
                      {activeChat.widgetName && (
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-brand-50 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300 border border-brand-200 dark:border-brand-800 max-w-full truncate">
                          {activeChat.widgetName}
                        </span>
                      )}
                      <SentimentBadge sentiment={activeChat.sentiment} />
                      <span className="inline-flex items-center gap-1 whitespace-nowrap">
                        <Clock className="w-3.5 h-3.5 text-neutral-400 dark:text-neutral-500 shrink-0" aria-hidden="true" />
                        <span>{formatFullTimestamp(activeChat.createdAt)}</span>
                      </span>
                      <span className="whitespace-nowrap">
                        {activeChat.messages.length}{" "}
                        {activeChat.messages.length === 1 ? "message" : "messages"}
                      </span>
                      {activeChatTotalTokens > 0 && (
                        <span className="whitespace-nowrap text-neutral-400 dark:text-neutral-500">
                          {activeChatTotalTokens.toLocaleString()} tokens
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Scrollable Messages Area */}
              <div
                ref={threadScrollRef}
                className="flex-1 min-h-0 overflow-y-auto px-3.5 py-4 sm:px-5 sm:py-5 space-y-4"
              >
                {activeChat.messages.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-center py-12">
                    <p className="text-sm text-neutral-500 dark:text-neutral-400">
                      This session has no messages yet.
                    </p>
                  </div>
                ) : (
                  activeChat.messages.map((msg) => {
                    const isUser = msg.senderType === "user";
                    const timeLabel = formatMessageTime(msg.timestamp);

                    return (
                      <div
                        key={msg.id}
                        className={cn(
                          "flex flex-col gap-1 min-w-0",
                          isUser ? "items-end" : "items-start"
                        )}
                      >
                        <div
                          className={cn(
                            "flex items-center gap-1.5 text-[11px] font-medium text-neutral-500 dark:text-neutral-400 px-1",
                            isUser && "flex-row-reverse"
                          )}
                        >
                          {isUser ? (
                            <User className="w-3 h-3 text-brand-600 dark:text-brand-400" aria-hidden="true" />
                          ) : (
                            <Bot className="w-3 h-3 text-ai-600 dark:text-ai-400" aria-hidden="true" />
                          )}
                          <span>{isUser ? "Visitor" : "Assistant"}</span>
                          {timeLabel && (
                            <span
                              title={formatFullTimestamp(msg.timestamp)}
                              className="font-normal text-neutral-400 dark:text-neutral-500"
                            >
                              {timeLabel}
                            </span>
                          )}
                        </div>

                        <div
                          className={cn(
                            "max-w-[88%] sm:max-w-[80%] lg:max-w-[78%] xl:max-w-2xl px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed shadow-xs min-w-0",
                            isUser
                              ? "bg-brand-600 text-white rounded-tr-sm"
                              : "bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 border border-neutral-200 dark:border-neutral-800 rounded-tl-sm"
                          )}
                        >
                          <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
                            {msg.content}
                          </p>

                          {msg.sources.length > 0 && (
                            <div
                              className={cn(
                                "mt-2 pt-2 border-t flex items-start gap-1.5 text-[11px] leading-snug",
                                isUser
                                  ? "border-white/20 text-brand-100"
                                  : "border-neutral-200/80 dark:border-neutral-800 text-neutral-500 dark:text-neutral-400"
                              )}
                            >
                              <FileText className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                              <span className="min-w-0 break-words [overflow-wrap:anywhere]">
                                Sources:{" "}
                                {msg.sources
                                  .map((s) => s.document_name || s.document_id)
                                  .join(", ")}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
