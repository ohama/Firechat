import type { FirestoreMessage } from '../../types/firestore';
import { cn } from '../../lib/utils';
import { MarkdownMessage } from './MarkdownMessage';

interface MessageBubbleProps {
  message: FirestoreMessage;
  isStreaming?: boolean;
}

function formatTimestamp(timestamp: FirestoreMessage['timestamp']): string {
  if (!timestamp) return '';

  const date = timestamp.toDate();
  return date.toLocaleTimeString('ko-KR', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
}

export function MessageBubble({ message, isStreaming = false }: MessageBubbleProps) {
  const isUser = message.role === 'user';
  const isAssistant = message.role === 'assistant';

  return (
    <div
      className={cn(
        'flex w-full mb-4 px-2 sm:px-0',
        isUser ? 'justify-end' : 'justify-start'
      )}
    >
      <div
        className={cn(
          'max-w-[85%] sm:max-w-[70%] rounded-lg px-3 py-2 sm:px-4 sm:py-2.5 break-words',
          isUser
            ? 'bg-blue-500 text-white'
            : 'bg-gray-200 text-gray-900 dark:bg-gray-700 dark:text-white',
          isStreaming && 'animate-pulse'
        )}
      >
        {/* Render markdown for assistant messages */}
        {isAssistant ? (
          <MarkdownMessage content={message.text} />
        ) : (
          <p className="text-sm sm:text-base whitespace-pre-wrap">{message.text}</p>
        )}

        {/* Show timestamp (not shown for streaming messages without timestamp) */}
        {message.timestamp && (
          <p
            className={cn(
              'text-xs mt-1',
              isUser
                ? 'text-blue-100'
                : 'text-gray-500 dark:text-gray-400'
            )}
          >
            {formatTimestamp(message.timestamp)}
          </p>
        )}
      </div>
    </div>
  );
}
