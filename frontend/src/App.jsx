import React, { useState, useEffect, useCallback } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import Header from './components/Header';
import ChatWindow from './components/ChatWindow';
import LandingHero from './components/LandingHero';
import Sidebar from './components/Sidebar';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import { chatAPI, mcpAPI } from './services/api';
import { useAuth } from './context/AuthContext';
import { parseUserMessage } from './utils/messageParser.js';

function App() {
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [sessions, setSessions] = useState([]);
  const [currentSessionId, setCurrentSessionId] = useState(null);
  const [sessionTitle, setSessionTitle] = useState('New chat');
  const navigate = useNavigate();
  const { user, login, signup, logout, loading, setError, error } = useAuth();

  const bootstrapChat = useCallback(async () => {
    try {
      const cachedSessions = JSON.parse(localStorage.getItem('devinsight_sessions') || '[]');
      if (cachedSessions.length > 0) {
        setSessions(cachedSessions);
        const cachedCurrent = localStorage.getItem('devinsight_current_session');
        if (cachedCurrent) {
          const cachedMessages = JSON.parse(localStorage.getItem(`devinsight_messages_${cachedCurrent}`) || '[]');
          setCurrentSessionId(cachedCurrent);
          setMessages(cachedMessages);
          const cachedTitle = cachedSessions.find((s) => (s._id || s.id) === cachedCurrent)?.title;
          if (cachedTitle) setSessionTitle(cachedTitle);
        }
      }
      await fetchSessions();
      await startNewSession();
    } catch (error) {
      console.error('Failed to bootstrap chat:', error);
    }
  }, []);

  useEffect(() => {
    if (user && !loading) {
      bootstrapChat();
      navigate('/dashboard', { replace: true });
    }
  }, [user, loading, bootstrapChat, navigate]);

  const fetchSessions = async () => {
    try {
      const res = await chatAPI.listSessions();
      // Backend returns: { success: true, data: [...] }
      const list = res.success ? (res.data || []) : [];
      setSessions(list);
      localStorage.setItem('devinsight_sessions', JSON.stringify(list));
    } catch (error) {
      console.error('Failed to fetch sessions:', error);
      // Use cached sessions if available
      const cached = JSON.parse(localStorage.getItem('devinsight_sessions') || '[]');
      setSessions(cached);
    }
  };

  const startNewSession = async () => {
    try {
      const res = await chatAPI.createSession(`New chat ${new Date().toLocaleString()}`);
      // Backend returns: { success: true, data: { id, title, createdAt } }
      const newId = res.success ? (res.data?.id || res.data?._id) : null;
      if (!newId) {
        throw new Error('Failed to create session');
      }
      setCurrentSessionId(newId);
      setSessionTitle(res.data?.title || 'New chat');
      setMessages([]);
      await fetchSessions();
      localStorage.setItem('devinsight_current_session', newId);
      localStorage.setItem(`devinsight_messages_${newId}`, JSON.stringify([]));
      return newId;
    } catch (error) {
      console.error('Failed to create session:', error);
      throw error;
    }
  };

  const loadSession = async (sessionId) => {
    try {
      const res = await chatAPI.getSession(sessionId);
      // Backend returns: { success: true, data: { _id, title, messages, ... } }
      if (!res.success || !res.data) {
        throw new Error('Session not found');
      }
      setCurrentSessionId(sessionId);
      setSessionTitle(res.data.title || 'New chat');
      const msgs = res.data.messages || [];
      setMessages(msgs);
      localStorage.setItem('devinsight_current_session', sessionId);
      localStorage.setItem(`devinsight_messages_${sessionId}`, JSON.stringify(msgs));
    } catch (error) {
      console.error('Failed to load session:', error);
      // Try to load from cache
      const cached = JSON.parse(localStorage.getItem(`devinsight_messages_${sessionId}`) || '[]');
      setMessages(cached);
    }
  };

  const persistMessage = async (msg, sessionId) => {
    try {
      const res = await chatAPI.addMessage(sessionId, msg);
      // Backend returns: { success: true, data: { ...session with updated messages } }
      if (res.success && res.data?.messages) {
        // Update from server response to ensure consistency
        localStorage.setItem(`devinsight_messages_${sessionId}`, JSON.stringify(res.data.messages));
      } else {
        // Fallback to local storage
        const existing = JSON.parse(localStorage.getItem(`devinsight_messages_${sessionId}`) || '[]');
        const next = [...existing, msg];
        localStorage.setItem(`devinsight_messages_${sessionId}`, JSON.stringify(next));
      }
    } catch (error) {
      console.error('Failed to persist message:', error);
      // Still save locally for offline support
      const existing = JSON.parse(localStorage.getItem(`devinsight_messages_${sessionId}`) || '[]');
      const next = [...existing, msg];
      localStorage.setItem(`devinsight_messages_${sessionId}`, JSON.stringify(next));
    }
  };


  const handleSendMessage = async (message) => {
    let sessionId = currentSessionId;
    if (!sessionId) {
      sessionId = await startNewSession();
    }

    const userMessage = {
      role: 'user',
      content: message,
      timestamp: new Date().toISOString(),
    };

    if (sessionTitle === 'New chat') {
      setSessionTitle(message.slice(0, 60) || 'New chat');
    }
    
    setMessages((prev) => [...prev, userMessage]);
    setIsLoading(true);
    if (sessionId) {
      await persistMessage(userMessage, sessionId);
    }

    try {
      const parsed = parseUserMessage(message);
      let response;

      switch (parsed.intent) {
        case 'analyze':
          if (!parsed.target) {
            response = {
              success: false,
              tool: 'analyzeCode',
              message: 'Please specify a file path to analyze. Example: "analyze backend/index.js"',
              data: null
            };
          } else {
            response = await mcpAPI.analyzeCode(parsed.target);
          }
          break;
        case 'explain':
          if (parsed.target) {
            response = await mcpAPI.explainCode(parsed.target, parsed.query);
          } else {
            response = {
              success: true,
              tool: 'explainCode',
              message: 'I can help explain code! Please specify a file path or ask a specific question.',
              data: {
                explanation: `To get accurate explanations, please:\n1. Specify a file path: "explain backend/index.js"\n2. Or ask a specific question about your codebase`
              }
            };
          }
          break;
        case 'findBug':
          response = await mcpAPI.findBug(parsed.query);
          // Check if response indicates no valid traceback
          if (response.success && (!response.data?.stack || (Array.isArray(response.data.stack) && response.data.stack.length === 0))) {
            response = {
              success: false,
              tool: 'findBug',
              message: 'DevInsight did not detect a valid error or traceback. Please paste the exact stack trace for accurate debugging.',
              data: {
                explanation:
                  'DevInsight did not detect a valid error or traceback. Please paste the exact stack trace for accurate debugging.'
              }
            };
          }
          break;
        case 'refactor':
          if (!parsed.target) {
            response = {
              success: false,
              tool: 'refactor',
              message: 'Please specify a file path to refactor. Example: "refactor backend/index.js"',
              data: null
            };
          } else {
            response = await mcpAPI.refactor(parsed.target);
          }
          break;
        case 'runTests':
          response = await mcpAPI.runTests();
          break;
        case 'gitHistory':
          response = await mcpAPI.gitHistory(parsed.query || null);
          break;
        default:
          response = {
            success: true,
            tool: 'help',
            message: 'How can I help you?',
            data: {
              explanation: `I can help you with:
- **Analyzing code**: "Analyze the code in [file path]"
- **Explaining code**: "Explain [file path]" or ask a question
- **Finding bugs**: Paste an error traceback
- **Refactoring**: "Refactor [file path]"
- **Running tests**: "Run tests"
- **Git history**: "Show git history" or "Git commits about [topic]"`
            }
          };
      }

      // Handle response structure consistently - prioritize explanation field
      let assistantContent = '';
      if (!response.success) {
        assistantContent = response.explanation || response.message || response.error || 'An error occurred';
      } else {
        // Priority: explanation > data.explanation > message > data.rootCause > data.summary > fallback
        assistantContent = response.explanation || 
          response.data?.explanation ||
          response.message ||
          response.data?.rootCause ||
          response.data?.summary ||
          (typeof response.data === 'string' ? response.data : 
           response.data ? JSON.stringify(response.data, null, 2) : 'Operation completed');
      }

      const assistantMessage = {
        role: 'assistant',
        content: assistantContent,
        tool: response.tool,
        data: response.data,
        success: response.success,
        timestamp: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, assistantMessage]);
      if (sessionId) {
        await persistMessage(assistantMessage, sessionId);
      }
      await fetchSessions();
    } catch (error) {
      const errorMessage = {
        role: 'assistant',
        content: `Error: ${error.message || 'Something went wrong. Please check that the backend server is running and try again.'}`,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, errorMessage]);
      if (sessionId) {
        await persistMessage(errorMessage, sessionId);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleAuthSubmit = async (mode, form) => {
    try {
      setError('');
      if (mode === 'signup') {
        await signup(form);
      } else {
        await login(form);
      }
      // Navigation will happen automatically via useEffect when user state updates
    } catch (error) {
      // Error already handled in AuthContext
      console.error('Auth error:', error);
    }
  };

  const handleLogout = () => {
    logout();
    setMessages([]);
    setSessions([]);
    setCurrentSessionId(null);
    setSessionTitle('New chat');
    localStorage.removeItem('devinsight_current_session');
    localStorage.removeItem('devinsight_sessions');
    navigate('/login', { replace: true });
  };

  const Dashboard = () => (
    <div className="flex h-screen bg-[#0B1224] text-white">
      <Sidebar
        user={user}
        sessions={sessions}
        currentSessionId={currentSessionId}
        onSelectSession={loadSession}
        onNewSession={startNewSession}
        onLogout={handleLogout}
      />
      <div className="flex-1 flex flex-col">
        <Header onNewChat={startNewSession} user={user} />
        <ChatWindow
          messages={messages}
          onSendMessage={handleSendMessage}
          isLoading={isLoading}
          sessionTitle={sessionTitle}
        />
      </div>
    </div>
  );

  return (
    <Routes>
      <Route
        path="/"
        element={
          <LandingHero
            onGetStarted={() => navigate('/signup')}
            onLogin={() => navigate('/login')}
          />
        }
      />
      <Route
        path="/login"
        element={
          user ? (
            <Navigate to="/dashboard" replace />
          ) : (
            <LoginPage
              onSubmit={(form) => handleAuthSubmit('login', form)}
              errorMessage={error}
            />
          )
        }
      />
      <Route
        path="/signup"
        element={
          user ? (
            <Navigate to="/dashboard" replace />
          ) : (
            <SignupPage
              onSubmit={(form) => handleAuthSubmit('signup', form)}
              errorMessage={error}
            />
          )
        }
      />
      <Route
        path="/dashboard"
        element={user ? <Dashboard /> : <Navigate to="/login" replace />}
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;


