import { useState, useEffect, useRef } from 'react';
import { LogOut, Download } from 'lucide-react';
import { useHotkeys } from 'react-hotkeys-hook';
import { MessageList } from './MessageList';
import { ChatInput } from './ChatInput';
import { ThemeToggle } from '../ui/ThemeToggle';
import { ConversationList } from './ConversationList';
import { ExportDialog } from './ExportDialog';
import { ErrorMessage } from './ErrorMessage';
import { TokenUsage } from './TokenUsage';
import { logout } from '../../lib/auth';
import { useAuth } from '../../hooks/useAuth';
import { useConversations } from '../../hooks/useConversations';
import { useMessages } from '../../hooks/useMessages';
import { useStreamingChat } from '../../hooks/useStreamingChat';
import { createConversation, addMessage, deleteConversation } from '../../lib/firestore';
import type { ChatMessage, ChatChunk } from '../../types/ai';

export function ChatContainer() {
  const { user } = useAuth();
  const [currentConversationId, setCurrentConversationId] = useState<string | undefined>(undefined);
  const [showExportDialog, setShowExportDialog] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUsage, setLastUsage] = useState<ChatChunk['usage'] | null>(null);
  const exportButtonRef = useRef<HTMLButtonElement>(null);

  // Real-time data from Firestore
  const { conversations, loading: conversationsLoading } = useConversations(user?.uid);
  const { messages, loading: messagesLoading } = useMessages(currentConversationId);

  // Streaming chat hook
  const { sendToAI, cancelStream, streaming, currentMessage } = useStreamingChat();

  // Keyboard shortcuts
  useHotkeys('mod+n', (e) => {
    e.preventDefault(); // Prevent browser new window
    handleNewChat();
  });

  // Close export dialog when clicking outside
  useEffect(() => {
    if (!showExportDialog) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (exportButtonRef.current && !exportButtonRef.current.contains(e.target as Node)) {
        setShowExportDialog(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showExportDialog]);

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error('로그아웃 실패:', error);
    }
  };

  const handleSendMessage = async (text: string) => {
    if (!user?.uid || streaming) return;

    // Clear any previous errors
    setError(null);

    try {
      let conversationId = currentConversationId;

      // Step 1: Save user message to Firestore
      if (!conversationId) {
        // Create new conversation with first message
        conversationId = await createConversation(user.uid, text);
        setCurrentConversationId(conversationId);
      } else {
        // Add message to existing conversation
        await addMessage(conversationId, text, 'user');
      }

      // Step 2: Build message history for AI
      const chatMessages: ChatMessage[] = [
        // Include previous messages for context
        ...messages.map(msg => ({
          role: msg.role,
          content: msg.text,
        })),
        // Add the new user message
        {
          role: 'user' as const,
          content: text,
        },
      ];

      // Step 3: Send to AI and get streaming response
      const result = await sendToAI(chatMessages, conversationId, (chunk) => {
        // Capture token usage from final chunk
        if (chunk.usage) {
          setLastUsage(chunk.usage);
        }
      });

      // Step 4: Save AI response to Firestore when streaming completes
      if (result && result.content) {
        await addMessage(conversationId, result.content, 'assistant');
      }
    } catch (error: any) {
      console.error('메시지 전송 실패:', error);

      // Map error codes to user-friendly Korean messages
      const errorMessages: Record<string, string> = {
        'unauthenticated': '인증에 실패했습니다. 다시 로그인해주세요.',
        'resource-exhausted': 'API 사용량 한도를 초과했습니다. 잠시 후 다시 시도하세요.',
        'unavailable': '서버에 연결할 수 없습니다. 네트워크를 확인하세요.',
        'internal': '서버 오류가 발생했습니다. 잠시 후 다시 시도하세요.',
      };

      const errorMessage = error?.message || '메시지 전송에 실패했습니다. 다시 시도하세요.';

      // Check if error message contains known error codes
      let displayMessage = errorMessage;
      for (const [code, message] of Object.entries(errorMessages)) {
        if (errorMessage.includes(code)) {
          displayMessage = message;
          break;
        }
      }

      setError(displayMessage);
    }
  };

  const handleNewChat = () => {
    setCurrentConversationId(undefined);
  };

  const handleSelectConversation = (id: string) => {
    setCurrentConversationId(id);
  };

  const handleDeleteConversation = async (id: string) => {
    try {
      await deleteConversation(id);
      // Clear current conversation if it was deleted
      if (id === currentConversationId) {
        setCurrentConversationId(undefined);
      }
    } catch (error) {
      console.error('대화 삭제 실패:', error);
    }
  };

  return (
    <div className="flex h-screen bg-white dark:bg-gray-900">
      {/* Sidebar - Conversation List */}
      <ConversationList
        conversations={conversations}
        currentId={currentConversationId}
        onSelect={handleSelectConversation}
        onNew={handleNewChat}
        onDelete={handleDeleteConversation}
        loading={conversationsLoading}
      />

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="border-b border-gray-200 dark:border-gray-700 px-4 py-3 flex items-center justify-between">
          <h1 className="text-xl font-semibold text-gray-900 dark:text-white">
            Firechat
          </h1>
          <div className="flex items-center gap-2">
            {/* Export Button - Only show when conversation is selected */}
            {currentConversationId && conversations.find(c => c.id === currentConversationId) && (
              <div className="relative">
                <button
                  ref={exportButtonRef}
                  onClick={() => setShowExportDialog(!showExportDialog)}
                  className="p-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
                  aria-label="내보내기"
                >
                  <Download className="w-5 h-5" />
                </button>
                {showExportDialog && (
                  <ExportDialog
                    conversation={conversations.find(c => c.id === currentConversationId)!}
                    messages={messages}
                    onClose={() => setShowExportDialog(false)}
                  />
                )}
              </div>
            )}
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

        {/* Error Message */}
        {error && (
          <ErrorMessage
            message={error}
            onDismiss={() => setError(null)}
          />
        )}

        {/* Empty States and Messages */}
        {!currentConversationId && conversations.length === 0 && !conversationsLoading ? (
          <div className="flex-1 flex items-center justify-center text-gray-500 dark:text-gray-400">
            <div className="text-center">
              <p className="text-lg mb-2">새 채팅을 시작하세요</p>
              <p className="text-sm">좌측 상단의 "새 채팅" 버튼을 클릭하거나 아래에 메시지를 입력하세요</p>
            </div>
          </div>
        ) : !currentConversationId ? (
          <div className="flex-1 flex items-center justify-center text-gray-500 dark:text-gray-400">
            <p className="text-lg">대화를 선택하거나 새 채팅을 시작하세요</p>
          </div>
        ) : (
          <MessageList
            messages={messages}
            loading={messagesLoading}
            streaming={streaming}
            streamingMessage={currentMessage}
          />
        )}

        {/* Token Usage */}
        {lastUsage && !streaming && (
          <TokenUsage usage={lastUsage} />
        )}

        {/* Input */}
        <ChatInput
          onSend={handleSendMessage}
          disabled={streaming}
          streaming={streaming}
          onCancel={cancelStream}
        />
      </div>
    </div>
  );
}
