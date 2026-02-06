import { Message } from './types/chat';

function App() {
  // Verify type imports work
  const testMessage: Message = {
    id: '1',
    text: 'Test',
    sender: 'user',
    timestamp: new Date().toISOString(),
  };

  return (
    <div className="min-h-screen bg-white text-gray-900 dark:bg-gray-900 dark:text-white">
      <h1 className="text-2xl font-bold p-4">Firechat</h1>
    </div>
  );
}

export default App;
