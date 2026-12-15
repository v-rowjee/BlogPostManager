import {
  ArrowUp,
  Check,
  Copy,
  CornerDownRight,
  LoaderCircle,
  RotateCcw,
  MessageSquareText,
  XIcon,
} from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";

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
            ? "z-40 h-[min(34rem,calc(100svh-6rem))] w-[min(22rem,calc(100vw-2rem))] rounded-2xl shadow-[0_8px_24px_rgba(15,29,43,0.08)] lg:z-30 lg:w-80 xl:w-[22rem]"
            : "z-30 h-11 w-[9.5rem] rounded-[22px]"
        }`}
      >
        <Card
          className={`relative flex size-full flex-col gap-0 overflow-hidden py-0 ring-0 transition-[border-radius,background-color,border-color,color] duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            open
              ? "rounded-2xl border border-border bg-card text-foreground"
              : "rounded-[22px] border border-transparent bg-primary text-primary-foreground"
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
                : "opacity-100 delay-150 duration-200 hover:bg-[oklch(0.391_0.09_240.876)]"
            }`}
          >
            <MessageSquareText className="size-4 shrink-0" aria-hidden="true" />
            <span>Ask this story</span>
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
              <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
                <div className="flex min-w-0 items-center gap-2">
                  <MessageSquareText className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <div className="min-w-0">
                    <h2 className="text-sm leading-5 font-medium">
                      Ask this story
                    </h2>
                    <p className="truncate text-xs text-muted-foreground">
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
                            className="text-muted-foreground hover:bg-muted hover:text-foreground"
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
                    className="text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    <XIcon className="size-4" />
                  </Button>
                </div>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto p-4">
                {messages.length === 0 ? (
                  <div className="flex h-full flex-col justify-between gap-4">
                    <div>
                      <h3 className="font-serif text-xl leading-tight">
                        Explore this story together
                      </h3>
                      <p className="mt-1 text-[13px] leading-5 text-secondary-foreground">
                        Answers come from this story only, with the passages they quote
                      </p>
                    </div>

                    <div className="space-y-2">
                      <p className="text-xs text-muted-foreground">
                        Try asking
                      </p>
                      <div className="grid gap-1.5">
                        {SUGGESTED_PROMPTS.map((prompt) => (
                          <Button
                            key={prompt}
                            type="button"
                            variant="outline"
                            onClick={() => void sendMessage(prompt)}
                            disabled={isSending}
                            className="h-auto w-full justify-between rounded-lg bg-card px-3 py-2 text-left text-[13px] font-normal whitespace-normal text-foreground hover:bg-muted"
                          >
                            <span>{prompt}</span>
                            <CornerDownRight className="size-4 shrink-0 text-muted-foreground" />
                          </Button>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div
                    className="flex flex-col gap-4"
                    role="log"
                    aria-label="Chat messages"
                  >
                    {messages.map((message) =>
                      message.role === "user" ? (
                        <div key={message.id} className="flex justify-end">
                          <div className="max-w-[85%] rounded-xl rounded-br-sm bg-accent px-3 py-2 text-sm leading-6 whitespace-pre-wrap text-accent-foreground">
                            {message.content}
                          </div>
                        </div>
                      ) : (
                        <div
                          key={message.id}
                          className="min-w-0"
                        >
                          <div className="min-w-0 space-y-2">
                            <div className="text-sm leading-6 text-foreground">
                              <ChatMarkdown>{message.content}</ChatMarkdown>
                            </div>
                            {message.sources && message.sources.length > 0 && (
                              <div className="border-l-2 border-border pl-3 text-xs leading-5 text-muted-foreground">
                                <span className="text-secondary-foreground">Quoted from the story</span>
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
                              className="-ml-1.5 h-6 gap-1 px-1.5 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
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
                    className="mt-4 flex items-center gap-2 text-xs text-muted-foreground"
                    role="status"
                  >
                    <LoaderCircle className="size-3.5 animate-spin" />
                    Reading the story
                  </p>
                )}
                {error && (
                  <p
                    className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-xs text-destructive"
                    role="alert"
                  >
                    {error}
                  </p>
                )}
              </div>

              <Separator />

              <div className="p-3">
                <form onSubmit={handleSubmit} className="w-full">
                  <InputGroup className="h-auto items-end rounded-xl bg-background py-1">
                    <InputGroupTextarea
                      value={input}
                      onChange={(event) => setInput(event.target.value)}
                      onKeyDown={handleKeyDown}
                      placeholder="Ask about this story"
                      aria-label="Message AI assistant"
                      rows={1}
                      className="min-h-8 max-h-28 px-3 py-1.5 text-base text-foreground md:text-sm placeholder:text-muted-foreground"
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
                        className="size-7 rounded-lg disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100"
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
