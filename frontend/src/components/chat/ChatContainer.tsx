import { useState } from 'react';
import { LogOut } from 'lucide-react';
import type { Message } from '../../types/chat';
import { MessageList } from './MessageList';
import { ChatInput } from './ChatInput';
import { ThemeToggle } from '../ui/ThemeToggle';
import { logout } from '../../lib/auth';

export function ChatContainer() {
  const [messages, setMessages] = useState<Message[]>([]);

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error('로그아웃 실패:', error);
    }
  };

  const handleSendMessage = (text: string) => {
    // Add user message
    const userMessage: Message = {
      id: `msg-${Date.now()}`,
      text,
      sender: 'user',
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);

    // Simulate AI response after a short delay
    setTimeout(() => {
      const aiMessage: Message = {
        id: `msg-${Date.now()}-ai`,
        text: '안녕하세요! 저는 AI 어시스턴트입니다. 현재는 시뮬레이션 응답입니다.',
        sender: 'ai',
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, aiMessage]);
    }, 500);
  };

  return (
    <div className="flex flex-col h-screen bg-white dark:bg-gray-900">
      {/* Header */}
      <div className="border-b border-gray-200 dark:border-gray-700 px-4 py-3 flex items-center justify-between">
        <h1 className="text-xl font-semibold text-gray-900 dark:text-white">
          Firechat
        </h1>
        <div className="flex items-center gap-2">
          <button
            onClick={handleLogout}
            className="p-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
            aria-label="로그아웃"
          >
            <LogOut className="w-5 h-5" />
          </button>
          <ThemeToggle />
        </div>
      </div>

      {/* Message List */}
      <MessageList messages={messages} />

      {/* Input */}
      <ChatInput onSend={handleSendMessage} />
    </div>
  );
}
