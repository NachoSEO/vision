interface Props {
  isConnected: boolean;
  error?: string;
  onNewSession: () => void;
}

export default function ConnectionStatus({
  isConnected,
  error,
  onNewSession,
}: Props) {
  return (
    <div className="border-b border-gray-200 bg-white px-3 py-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div
            className={`w-2 h-2 rounded-full ${isConnected ? "bg-green-500" : "bg-red-500"}`}
          />
          <span className="text-xs text-gray-500">
            {isConnected ? "Connected" : "Disconnected"}
          </span>
        </div>
        <button
          onClick={onNewSession}
          className="text-xs text-gray-400 hover:text-gray-600 transition-colors"
        >
          New Chat
        </button>
      </div>
      {!isConnected && error && (
        <p className="text-[10px] text-red-500 mt-1 break-all">{error}</p>
      )}
    </div>
  );
}
