import {
  ArrowUp,
  Check,
  Copy,
  CornerDownRight,
  LoaderCircle,
  RotateCcw,
  Sparkles,
  XIcon,
} from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from "@/components/ui/input-group";
import { Separator } from "@/components/ui/separator";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  ChatMarkdown,
  MarkdownText,
} from "@/features/blog/components/ChatMarkdown";
import {
  readerAssistantService,
  type ReaderAssistantSource,
} from "@/services/reader-assistant.service";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  sources?: ReaderAssistantSource[];
}

interface BlogReaderAssistantProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  postId: string;
  postTitle: string;
  postAuthor: string;
}

const SUGGESTED_PROMPTS = [
  "Summarize the key takeaways",
  "Explain the main concepts simply",
  "What questions does this raise?",
  "Pull out notable insights",
];

function formatCurrentTime() {
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date());
}

export default function BlogReaderAssistant({
  open,
  onOpenChange,
  postId,
  postTitle,
  postAuthor,
}: BlogReaderAssistantProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messageSequenceRef = useRef(0);

  useEffect(() => {
    if (open && messages.length > 0) {
      messagesEndRef.current?.scrollIntoView?.({ behavior: "smooth" });
    }
  }, [open, messages.length]);

  const sendMessage = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || isSending) return;

    const timestamp = formatCurrentTime();
    const baseId = `${Date.now()}-${messageSequenceRef.current++}`;

    setMessages((previous) => [
      ...previous,
      { id: `${baseId}-user`, role: "user", content: text, timestamp },
    ]);
    setInput("");
    setError("");
    setIsSending(true);

    try {
      const response = await readerAssistantService.ask(postId, text);
      setMessages((previous) => [
        ...previous,
        {
          id: `${baseId}-assistant`,
          role: "assistant",
          content: response.answer,
          timestamp: formatCurrentTime(),
          sources: response.sources,
        },
      ]);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "The assistant could not answer. Please try again.",
      );
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void sendMessage(input);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void sendMessage(input);
    }
  };

  const handleCopy = async (message: ChatMessage) => {
    try {
      await navigator.clipboard?.writeText(message.content);
      setCopiedId(message.id);
      window.setTimeout(() => {
        setCopiedId((current) => (current === message.id ? null : current));
      }, 1500);
    } catch {
      // Clipboard API may be unavailable in restricted contexts.
    }
  };

  return (
    <>
      <div
        aria-hidden="true"
        className={`hidden shrink-0 transition-[width,margin] duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] lg:block ${
          open ? "ml-5 w-80 xl:w-[22rem]" : "ml-0 w-0"
        }`}
      />

      <aside
        aria-label="AI Assistant"
        className={`fixed right-4 bottom-4 overflow-hidden sm:right-6 sm:bottom-6 transition-[width,height,border-radius,box-shadow] duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          open
            ? "z-40 h-[min(34rem,calc(100svh-6rem))] w-[min(22rem,calc(100vw-2rem))] rounded-2xl shadow-md lg:z-30 lg:w-80 xl:w-[22rem]"
            : "z-30 h-11 w-[9.5rem] rounded-[22px]"
        }`}
      >
        <Card
          className={`relative flex size-full flex-col gap-0 overflow-hidden py-0 ring-0 transition-[border-radius,background-color,border-color,color] duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            open
              ? "rounded-2xl border border-sky-200/80 bg-white text-[#0c2d48]"
              : "rounded-[22px] border border-sky-700/20 bg-[#0c2d48] text-white"
          }`}
        >
          <button
            type="button"
            onClick={() => onOpenChange(true)}
            aria-label="Open AI Assistant"
            aria-hidden={open}
            tabIndex={open ? -1 : 0}
            className={`absolute inset-0 z-10 flex cursor-pointer items-center justify-center gap-2 pr-4 pl-3 text-sm font-medium whitespace-nowrap text-white transition-[opacity,background-color] ${
              open
                ? "pointer-events-none opacity-0 duration-100"
                : "opacity-100 delay-150 duration-200 hover:bg-sky-800"
            }`}
          >
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-sky-400/20 text-sky-200">
              <Sparkles className="size-3.5" />
            </span>
            <span>AI Assistant</span>
          </button>

          <div
            aria-hidden={!open}
            inert={!open}
            className={`flex h-[min(34rem,calc(100svh-6rem))] w-[min(22rem,calc(100vw-2rem))] flex-col transition-[opacity,transform] lg:w-80 xl:w-[22rem] ${
              open
                ? "scale-100 opacity-100 delay-100 duration-200 ease-out"
                : "pointer-events-none scale-95 opacity-0 duration-100"
            }`}
          >
            <TooltipProvider>
              <div className="flex items-center justify-between gap-2 border-b border-sky-100 bg-sky-50/50 px-3.5 py-2.5">
                <div className="flex min-w-0 items-center gap-2">
                  <Sparkles className="size-4 shrink-0 text-sky-700" />
                  <div className="min-w-0">
                    <h2 className="m-0 font-heading text-sm font-semibold leading-tight text-[#0c2d48]">
                      AI Assistant
                    </h2>
                    <p className="truncate text-[11px] text-slate-500">
                      {postTitle} · {postAuthor}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-0.5">
                  {messages.length > 0 && (
                    <Tooltip>
                      <TooltipTrigger
                        render={
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => {
                              setMessages([]);
                              setError("");
                            }}
                            disabled={isSending}
                            aria-label="Clear conversation"
                            className="text-slate-500 hover:bg-sky-100 hover:text-sky-900"
                          />
                        }
                      >
                        <RotateCcw className="size-3.5" />
                      </TooltipTrigger>
                      <TooltipContent side="bottom">New chat</TooltipContent>
                    </Tooltip>
                  )}

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => onOpenChange(false)}
                    aria-label="Close AI assistant"
                    className="text-slate-500 hover:bg-sky-100 hover:text-sky-900"
                  >
                    <XIcon className="size-4" />
                  </Button>
                </div>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto px-3.5 py-3.5">
                {messages.length === 0 ? (
                  <div className="flex h-full flex-col justify-between gap-4">
                    <div className="px-1 pt-1">
                      <h3 className="font-['Newsreader',Georgia,serif] text-lg font-medium text-[#0c2d48]">
                        Explore this story together
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Pick a prompt or ask anything about this story.
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <p className="px-1 text-[11px] font-medium uppercase tracking-wider text-slate-400">
                        Suggested prompts
                      </p>
                      <div className="grid gap-1.5">
                        {SUGGESTED_PROMPTS.map((prompt) => (
                          <Button
                            key={prompt}
                            type="button"
                            variant="outline"
                            onClick={() => void sendMessage(prompt)}
                            disabled={isSending}
                            className="h-auto w-full justify-between rounded-xl border-sky-100 bg-sky-50/40 px-3 py-2 text-left text-xs font-medium whitespace-normal text-[#0c2d48] hover:border-sky-200 hover:bg-sky-50"
                          >
                            <span>{prompt}</span>
                            <CornerDownRight className="size-3.5 shrink-0 text-sky-700" />
                          </Button>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div
                    className="flex flex-col gap-3"
                    role="log"
                    aria-label="Chat messages"
                  >
                    {messages.map((message) =>
                      message.role === "user" ? (
                        <div key={message.id} className="flex justify-end">
                          <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-sky-800 px-3 py-2 text-sm leading-relaxed whitespace-pre-wrap text-white">
                            {message.content}
                          </div>
                        </div>
                      ) : (
                        <div
                          key={message.id}
                          className="flex items-start gap-2"
                        >
                          <Avatar size="sm" className="mt-0.5 shrink-0">
                            <AvatarFallback className="bg-sky-100 text-sky-800">
                              <Sparkles className="size-3" />
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="rounded-2xl rounded-tl-sm border border-sky-100 bg-sky-50/70 px-3 py-2 text-sm leading-relaxed text-[#0c2d48]">
                              <ChatMarkdown>{message.content}</ChatMarkdown>
                            </div>
                            {message.sources && message.sources.length > 0 && (
                              <div className="px-1 text-[11px] leading-relaxed text-slate-500">
                                <span className="font-medium">Sources</span>
                                <ol className="mt-1 list-inside list-decimal space-y-1">
                                  {message.sources.map((source) => (
                                    <li
                                      key={source.number}
                                      value={source.number}
                                    >
                                      “<MarkdownText>{source.excerpt}</MarkdownText>”
                                    </li>
                                  ))}
                                </ol>
                              </div>
                            )}
                            <Button
                              type="button"
                              variant="ghost"
                              size="xs"
                              onClick={() => void handleCopy(message)}
                              aria-label="Copy response"
                              className="h-5 gap-1 px-1.5 text-[11px] text-slate-400 hover:bg-sky-50 hover:text-sky-800"
                            >
                              {copiedId === message.id ? (
                                <>
                                  <Check className="size-3" />
                                  Copied
                                </>
                              ) : (
                                <>
                                  <Copy className="size-3" />
                                  Copy
                                </>
                              )}
                            </Button>
                          </div>
                        </div>
                      ),
                    )}
                    <div ref={messagesEndRef} />
                  </div>
                )}
                {isSending && (
                  <p
                    className="mt-3 flex items-center gap-2 text-xs text-slate-500"
                    role="status"
                  >
                    <LoaderCircle className="size-3.5 animate-spin" />
                    Searching this story...
                  </p>
                )}
                {error && (
                  <p
                    className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700"
                    role="alert"
                  >
                    {error}
                  </p>
                )}
              </div>

              <Separator className="bg-sky-100" />

              <div className="bg-white p-2.5">
                <form onSubmit={handleSubmit} className="w-full">
                  <InputGroup className="h-auto items-end rounded-xl border-sky-200 bg-sky-50/40 py-1 focus-within:border-sky-400">
                    <InputGroupTextarea
                      value={input}
                      onChange={(event) => setInput(event.target.value)}
                      onKeyDown={handleKeyDown}
                      placeholder="Ask a question about this story..."
                      aria-label="Message AI assistant"
                      rows={1}
                      className="min-h-8 max-h-28 px-3 py-1.5 text-base text-[#0c2d48] md:text-sm placeholder:text-slate-400"
                    />
                    <InputGroupAddon
                      align="inline-end"
                      className="pr-1.5 pb-0.5"
                    >
                      <InputGroupButton
                        type="submit"
                        variant="default"
                        size="icon-sm"
                        disabled={!input.trim() || isSending}
                        aria-label="Send message"
                        className="size-7 rounded-lg bg-sky-800 text-white hover:bg-sky-900 disabled:bg-slate-200 disabled:text-slate-400"
                      >
                        <ArrowUp className="size-3.5" />
                      </InputGroupButton>
                    </InputGroupAddon>
                  </InputGroup>
                </form>
              </div>
            </TooltipProvider>
          </div>
        </Card>
      </aside>
    </>
  );
}
