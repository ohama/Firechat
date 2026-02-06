import { useEffect, useRef } from 'react';
import type { FirestoreMessage } from '../../types/firestore';
import { MessageBubble } from './MessageBubble';
import { TypingIndicator } from './TypingIndicator';

interface StreamingMessage {
  id: string;
  content: string;
  done: boolean;
}

interface MessageListProps {
  messages: FirestoreMessage[];
  loading?: boolean;
  streaming?: boolean;
  streamingMessage?: StreamingMessage | null;
}

export function MessageList({
  messages,
  loading = false,
  streaming = false,
  streamingMessage = null
}: MessageListProps) {
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when new messages arrive or streaming updates
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingMessage?.content]);

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center text-gray-500 dark:text-gray-400">
        <p className="text-center">메시지 로딩 중...</p>
      </div>
    );
  }

  if (messages.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-gray-500 dark:text-gray-400">
        <p className="text-center">
          메시지를 입력하여 대화를 시작하세요
        </p>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto px-4 py-4">
      {messages.map((message) => (
        <MessageBubble key={message.id} message={message} />
      ))}

      {/* Show typing indicator when streaming starts (no content yet) */}
      {streaming && !streamingMessage?.content && (
        <TypingIndicator />
      )}

      {/* Show streaming message as it's being generated */}
      {streamingMessage && streamingMessage.content && (
        <MessageBubble
          key={streamingMessage.id}
          message={{
            id: streamingMessage.id,
            text: streamingMessage.content,
            role: 'assistant',
            timestamp: null as any, // Streaming message doesn't have timestamp yet
          }}
          isStreaming={!streamingMessage.done}
        />
      )}

      <div ref={messagesEndRef} />
    </div>
  );
}
