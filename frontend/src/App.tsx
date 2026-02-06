import { ThemeProvider } from 'next-themes';
import { ChatContainer } from './components/chat/ChatContainer';

function App() {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <ChatContainer />
    </ThemeProvider>
  );
}

export default App;
