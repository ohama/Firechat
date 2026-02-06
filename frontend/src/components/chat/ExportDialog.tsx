import { FileJson, FileText } from 'lucide-react';
import type { Conversation, FirestoreMessage } from '@/types/firestore';
import { exportAsJSON, exportAsMarkdown } from '@/lib/export';

interface ExportDialogProps {
  conversation: Conversation;
  messages: FirestoreMessage[];
  onClose: () => void;
}

export function ExportDialog({ conversation, messages, onClose }: ExportDialogProps) {
  const handleExportJSON = () => {
    exportAsJSON(conversation, messages);
    onClose();
  };

  const handleExportMarkdown = () => {
    exportAsMarkdown(conversation, messages);
    onClose();
  };

  return (
    <div className="absolute top-full right-0 mt-1 w-56 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg overflow-hidden z-50">
      <button
        onClick={handleExportJSON}
        className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
      >
        <FileJson className="w-5 h-5 text-gray-600 dark:text-gray-400" />
        <span className="text-sm text-gray-900 dark:text-gray-100">JSON으로 내보내기</span>
      </button>
      <button
        onClick={handleExportMarkdown}
        className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors border-t border-gray-200 dark:border-gray-700"
      >
        <FileText className="w-5 h-5 text-gray-600 dark:text-gray-400" />
        <span className="text-sm text-gray-900 dark:text-gray-100">Markdown으로 내보내기</span>
      </button>
    </div>
  );
}
