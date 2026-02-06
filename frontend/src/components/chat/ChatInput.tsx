import { useState, type KeyboardEvent } from 'react';
import { Send, X } from 'lucide-react';
import { cn } from '../../lib/utils';

interface ChatInputProps {
  onSend: (message: string) => void;
  disabled?: boolean;
  streaming?: boolean;
  onCancel?: () => void;
}

export function ChatInput({ onSend, disabled = false, streaming = false, onCancel }: ChatInputProps) {
  const [input, setInput] = useState('');

  const handleSend = () => {
    const trimmedInput = input.trim();
    if (!trimmedInput || disabled) return;

    onSend(trimmedInput);
    setInput('');
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    // Enter without Shift = send message
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
    // Shift+Enter = allow default newline behavior
  };

  return (
    <div className="border-t border-gray-200 dark:border-gray-700 p-3 sm:p-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:pb-4">
      <div className="flex gap-2">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={disabled || streaming}
          placeholder={streaming ? "AI가 응답 중..." : "메시지를 입력하세요... (Enter: 전송, Shift+Enter: 줄바꿈)"}
          className={cn(
            'flex-1 resize-none rounded-lg border border-gray-300 dark:border-gray-600',
            'bg-white dark:bg-gray-800 text-gray-900 dark:text-white',
            'px-3 py-2 sm:px-4 sm:py-2 focus:outline-none focus:ring-2 focus:ring-blue-500',
            'disabled:opacity-50 disabled:cursor-not-allowed',
            'max-h-32 text-base'
          )}
          rows={1}
        />
        {streaming ? (
          <button
            type="button"
            onClick={onCancel}
            className={cn(
              'px-3 py-2 sm:px-4 sm:py-2 rounded-lg bg-red-500 text-white',
              'hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-red-500',
              'transition-colors'
            )}
            aria-label="스트리밍 취소"
          >
            <X className="w-5 h-5" />
          </button>
        ) : (
          <button
            onClick={handleSend}
            disabled={disabled || !input.trim()}
            className={cn(
              'px-3 py-2 sm:px-4 sm:py-2 rounded-lg bg-blue-500 text-white',
              'hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500',
              'disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-blue-500',
              'transition-colors'
            )}
            aria-label="메시지 전송"
          >
            <Send className="w-5 h-5" />
          </button>
        )}
      </div>
    </div>
  );
}
