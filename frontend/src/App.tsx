import { useState } from 'react';
import { ThemeProvider } from 'next-themes';
import { AuthProvider, useAuthContext, LoginForm, SignupForm } from './components/auth';
import { ChatContainer } from './components/chat/ChatContainer';

function AuthenticatedApp() {
  const { isAuthenticated } = useAuthContext();
  const [showSignup, setShowSignup] = useState(false);

  if (!isAuthenticated) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-100 dark:bg-gray-900 p-4">
        {showSignup ? (
          <SignupForm onToggleLogin={() => setShowSignup(false)} />
        ) : (
          <LoginForm onToggleSignup={() => setShowSignup(true)} />
        )}
      </div>
    );
  }

  return <ChatContainer />;
}

function App() {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <AuthProvider>
        <AuthenticatedApp />
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
