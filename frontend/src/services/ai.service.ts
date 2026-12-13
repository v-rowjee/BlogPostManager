import { apiRequest } from "@/services/api";
import { useAuthStore } from "@/stores/auth.store";

export type AITone = "professional" | "casual" | "engaging" | "academic";

interface AIContentRequest {
  content: string;
}

interface AITextResponse {
  text: string;
}

interface AITitlesResponse {
  titles: string[];
}

const post = <TResponse>(path: string, body: object) =>
  apiRequest<TResponse>(path, {
    method: "POST",
    body: JSON.stringify(body),
    token: useAuthStore.getState().token,
  });

export const aiService = {
  improve: (content: string) =>
    post<AITextResponse>("/AI/improve", { content } satisfies AIContentRequest),
  continue: (content: string) =>
    post<AITextResponse>("/AI/continue", { content } satisfies AIContentRequest),
  summarise: (content: string) =>
    post<AITextResponse>("/AI/summarise", { content } satisfies AIContentRequest),
  suggestTitles: (content: string) =>
    post<AITitlesResponse>(
      "/AI/suggest-titles",
      { content } satisfies AIContentRequest,
    ),
  changeTone: (content: string, tone: AITone) =>
    post<AITextResponse>("/AI/change-tone", { content, tone }),
};
