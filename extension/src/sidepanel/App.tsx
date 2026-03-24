import { useChat } from "./hooks/useChat";
import ConnectionStatus from "./components/ConnectionStatus";
import ChatWindow from "./components/ChatWindow";
import ChatInput from "./components/ChatInput";

export default function App() {
  const {
    messages,
    isLoading,
    isConnected,
    connectionError,
    sendMessage,
    newSession,
  } = useChat();

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      <ConnectionStatus
        isConnected={isConnected}
        error={connectionError}
        onNewSession={newSession}
      />
      <ChatWindow messages={messages} isLoading={isLoading} />
      <ChatInput
        onSend={sendMessage}
        disabled={!isConnected || isLoading}
        isLoading={isLoading}
      />
    </div>
  );
}
