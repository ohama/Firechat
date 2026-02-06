interface TokenUsageProps {
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

export function TokenUsage({ usage }: TokenUsageProps) {
  return (
    <div className="text-xs text-gray-400 dark:text-gray-500 text-right px-4 py-1">
      토큰: {usage.prompt_tokens} (입력) + {usage.completion_tokens} (출력) = {usage.total_tokens} 총
    </div>
  );
}
