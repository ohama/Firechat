interface ErrorMessageProps {
  message: string;
  onRetry?: () => void;
  onDismiss: () => void;
}

export function ErrorMessage({ message, onRetry, onDismiss }: ErrorMessageProps) {
  return (
    <div className="mx-4 mb-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
      <div className="flex items-start gap-3">
        <span className="text-red-500 dark:text-red-400">⚠️</span>
        <div className="flex-1">
          <p className="text-sm text-red-800 dark:text-red-200">{message}</p>
          <div className="mt-2 flex gap-2">
            {onRetry && (
              <button
                onClick={onRetry}
                className="text-xs text-red-600 dark:text-red-400 hover:underline"
              >
                다시 시도
              </button>
            )}
            <button
              onClick={onDismiss}
              className="text-xs text-gray-500 dark:text-gray-400 hover:underline"
            >
              닫기
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
