import { useState, useCallback } from 'react';
import { auth } from '@/lib/firebase';
import type { ChatChunk, ChatMessage } from '@/types/ai';

const FUNCTIONS_URL = import.meta.env.VITE_FUNCTIONS_URL || 'http://127.0.0.1:5001/firechat-f7b9e/us-central1';

interface StreamingMessage {
  id: string;
  content: string;
  done: boolean;
  usage?: ChatChunk['usage'];
}

export function useStreamingChat() {
  const [streaming, setStreaming] = useState(false);
  const [currentMessage, setCurrentMessage] = useState<StreamingMessage | null>(null);
  const [abortController, setAbortController] = useState<AbortController | null>(null);

  const sendToAI = useCallback(async (
    messages: ChatMessage[],
    conversationId: string,
    onChunk?: (chunk: ChatChunk) => void
  ) => {
    const user = auth.currentUser;
    if (!user) throw new Error('Not authenticated');

    const token = await user.getIdToken();
    const controller = new AbortController();
    setAbortController(controller);
    setStreaming(true);

    const messageId = crypto.randomUUID();
    setCurrentMessage({ id: messageId, content: '', done: false });

    try {
      const response = await fetch(`${FUNCTIONS_URL}/chatCompletion`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ messages, conversationId }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'API request failed');
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error('No response body');

      const decoder = new TextDecoder();
      let accumulated = '';
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            if (data === '[DONE]') continue;
            try {
              const chunk: ChatChunk = JSON.parse(data);
              accumulated += chunk.content;
              setCurrentMessage({
                id: messageId,
                content: accumulated,
                done: chunk.done,
                usage: chunk.usage,
              });
              onChunk?.(chunk);
            } catch (e) {
              console.error('Failed to parse chunk:', data);
            }
          }
        }
      }

      return { id: messageId, content: accumulated };
    } catch (error: any) {
      if (error.name === 'AbortError') {
        console.log('Stream cancelled by user');
        return null;
      }
      throw error;
    } finally {
      setStreaming(false);
      setAbortController(null);
      setCurrentMessage(null);
    }
  }, []);

  const cancelStream = useCallback(() => {
    abortController?.abort();
  }, [abortController]);

  return { sendToAI, cancelStream, streaming, currentMessage };
}
