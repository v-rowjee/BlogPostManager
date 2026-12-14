import { apiRequest } from "@/services/api";
import { useAuthStore } from "@/stores/auth.store";

export interface ReaderAssistantSource {
  number: number;
  title: string;
  excerpt: string;
  chunkIndex: number;
}

export interface ReaderAssistantResponse {
  answer: string;
  sources: ReaderAssistantSource[];
}

export const readerAssistantService = {
  ask: (postId: string, question: string) =>
    apiRequest<ReaderAssistantResponse>("/reader-assistant/ask", {
      method: "POST",
      body: JSON.stringify({ postId, question }),
      token: useAuthStore.getState().token,
    }),
};
