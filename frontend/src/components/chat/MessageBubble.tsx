import type { Message } from '../../types/chat';
import { cn } from '../../lib/utils';

interface MessageBubbleProps {
  message: Message;
}

export function MessageBubble({ message }: MessageBubbleProps) {
  const isUser = message.sender === 'user';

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
            : 'bg-gray-200 text-gray-900 dark:bg-gray-700 dark:text-white'
        )}
      >
        <p className="text-sm sm:text-base whitespace-pre-wrap">{message.text}</p>
      </div>
    </div>
  );
}
