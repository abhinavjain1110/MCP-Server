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
  const [theme, setTheme] = useState(() => localStorage.getItem('devinsight_theme') || 'light');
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
      const serverSessions = await fetchSessions();
      // Only create a new session when there are no sessions anywhere and no current session cached
      const hasAnySession = (serverSessions && serverSessions.length > 0) || (cachedSessions && cachedSessions.length > 0);
      const cachedCurrent = localStorage.getItem('devinsight_current_session');
      if (!hasAnySession && !cachedCurrent) {
        await startNewSession();
      } else if (cachedCurrent && (!messages || messages.length === 0)) {
        await loadSession(cachedCurrent);
      }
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

  // Apply theme to document root and persist
  useEffect(() => {
    try {
      if (theme === 'dark') document.documentElement.classList.add('dark');
      else document.documentElement.classList.remove('dark');
      localStorage.setItem('devinsight_theme', theme);
    } catch (e) {
      console.error('Failed to apply theme:', e);
    }
  }, [theme]);

  const toggleTheme = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'));

  const fetchSessions = async () => {
    try {
      const res = await chatAPI.listSessions();
      // Backend returns: { success: true, data: [...] }
      const list = res.success ? (res.data || []) : [];
      setSessions(list);
      localStorage.setItem('devinsight_sessions', JSON.stringify(list));
      return list;
    } catch (error) {
      console.error('Failed to fetch sessions:', error);
      // Use cached sessions if available
      const cached = JSON.parse(localStorage.getItem('devinsight_sessions') || '[]');
      setSessions(cached);
      return cached;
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
      // Ensure messages array is properly formatted with all required fields
      const msgs = (res.data.messages || []).map(msg => ({
        role: msg.role || 'user',
        content: msg.content || '',
        tool: msg.tool || null,
        data: msg.data || null,
        success: msg.success !== undefined ? msg.success : true,
        timestamp: msg.timestamp || new Date().toISOString()
      }));
      setMessages(msgs);
      localStorage.setItem('devinsight_current_session', sessionId);
      localStorage.setItem(`devinsight_messages_${sessionId}`, JSON.stringify(msgs));
      // Update sessions list to reflect any title changes
      await fetchSessions();
    } catch (error) {
      console.error('Failed to load session:', error);
      // Try to load from cache
      const cached = JSON.parse(localStorage.getItem(`devinsight_messages_${sessionId}`) || '[]');
      setMessages(cached);
      // Still set the session ID even if loading from cache
      setCurrentSessionId(sessionId);
    }
  };

  const persistMessage = async (msg, sessionId) => {
    try {
      // Ensure message has all required fields
      const messageToSave = {
        role: msg.role || 'user',
        content: msg.content || '',
        tool: msg.tool || null,
        data: msg.data || null,
        timestamp: msg.timestamp || new Date().toISOString()
      };
      
      const res = await chatAPI.addMessage(sessionId, messageToSave);
      // Backend returns: { success: true, data: { ...session with updated messages } }
      if (res.success && res.data?.messages) {
        // Update from server response to ensure consistency
        const serverMessages = res.data.messages.map(m => ({
          role: m.role || 'user',
          content: m.content || '',
          tool: m.tool || null,
          data: m.data || null,
          success: m.success !== undefined ? m.success : true,
          timestamp: m.timestamp || new Date().toISOString()
        }));
        localStorage.setItem(`devinsight_messages_${sessionId}`, JSON.stringify(serverMessages));
        // Update local messages state if this is the current session
        if (sessionId === currentSessionId) {
          setMessages(serverMessages);
        }
      } else {
        // Fallback to local storage
        const existing = JSON.parse(localStorage.getItem(`devinsight_messages_${sessionId}`) || '[]');
        const next = [...existing, messageToSave];
        localStorage.setItem(`devinsight_messages_${sessionId}`, JSON.stringify(next));
      }
    } catch (error) {
      console.error('Failed to persist message:', error);
      // Still save locally for offline support
      const existing = JSON.parse(localStorage.getItem(`devinsight_messages_${sessionId}`) || '[]');
      const messageToSave = {
        role: msg.role || 'user',
        content: msg.content || '',
        tool: msg.tool || null,
        data: msg.data || null,
        timestamp: msg.timestamp || new Date().toISOString()
      };
      const next = [...existing, messageToSave];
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
          // Determine if this is static analysis (has target file) or traceback analysis
          if (parsed.target && parsed.bugDetectionType === 'static') {
            // Static bug detection for a file
            response = await mcpAPI.findBug(null, parsed.target);
          } else {
            // Traceback-based bug detection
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
        // Error responses: explanation > message > error
        assistantContent = response.explanation || response.message || response.error || 'An error occurred';
      } else {
        // Success responses: explanation > data.explanation > message > data.rootCause > data.summary > fallback
        assistantContent = response.explanation || 
          response.data?.explanation ||
          response.message ||
          response.data?.rootCause ||
          response.data?.summary ||
          (typeof response.data === 'string' ? response.data : 
           response.data ? JSON.stringify(response.data, null, 2) : 'Operation completed');
      }
      
      // Ensure we have some content
      if (!assistantContent || assistantContent.trim().length === 0) {
        assistantContent = response.success 
          ? 'Operation completed successfully.' 
          : 'An error occurred while processing your request.';
      }

      const assistantMessage = {
        role: 'assistant',
        content: assistantContent,
        tool: response.tool,
        data: response.data,
        success: response.success,
        timestamp: new Date().toISOString(),
      };

      // Fake streaming: if the assistant content is long, gradually reveal it
      const streamThreshold = 120;
      if (assistantMessage.content && assistantMessage.content.length > streamThreshold) {
        const fullText = assistantMessage.content;
        const placeholder = { ...assistantMessage, content: '' };
        setMessages((prev) => [...prev, placeholder]);

        // Slowly append chunks to the last message
        await new Promise((resolve) => {
          const chunkSize = 60;
          let index = 0;
          const iv = setInterval(() => {
            index += chunkSize;
            const next = fullText.slice(0, Math.min(index, fullText.length));
            setMessages((prev) => {
              const copy = [...prev];
              copy[copy.length - 1] = { ...copy[copy.length - 1], content: next };
              return copy;
            });
            if (index >= fullText.length) {
              clearInterval(iv);
              resolve();
            }
          }, 60);
        });

        // Persist final assistant message once streaming completes
        const finalMsg = { ...assistantMessage, content: fullText };
        if (sessionId) await persistMessage(finalMsg, sessionId);
      } else {
        setMessages((prev) => [...prev, assistantMessage]);
        if (sessionId) {
          await persistMessage(assistantMessage, sessionId);
        }
      }
      await fetchSessions();
    } catch (error) {
      console.error('Error in handleSendMessage:', error);
      const errorMessage = {
        role: 'assistant',
        content: `Error: ${error.response?.data?.error || error.response?.data?.message || error.message || 'Something went wrong. Please check that the backend server is running and try again.'}`,
        tool: null,
        data: null,
        success: false,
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

  const renameSession = async (id, title) => {
    try {
      const res = await chatAPI.renameSession(id, title);
      if (res.success) {
        const updated = (sessions || []).map(s => (s._id === id || s.id === id ? { ...s, title } : s));
        setSessions(updated);
        localStorage.setItem('devinsight_sessions', JSON.stringify(updated));
        if (currentSessionId === id) setSessionTitle(title);
      } else {
        console.error('Rename failed:', res.error);
      }
    } catch (e) {
      console.error('Rename error:', e);
    }
  };

  const deleteSession = async (id) => {
    try {
      const res = await chatAPI.deleteSession(id);
      if (res.success) {
        const remaining = (sessions || []).filter(s => !(s._id === id || s.id === id));
        setSessions(remaining);
        localStorage.setItem('devinsight_sessions', JSON.stringify(remaining));
        // Remove stored messages and current session if it was deleted
        localStorage.removeItem(`devinsight_messages_${id}`);
        const wasCurrent = currentSessionId === id;
        if (wasCurrent) {
          if (remaining.length > 0) {
            const next = remaining[0];
            await loadSession(next._id || next.id);
          } else {
            // No sessions left: create a new one
            await startNewSession();
          }
        }
      } else {
        console.error('Delete failed:', res.error);
      }
    } catch (e) {
      console.error('Delete session error:', e);
    }
  };

  const Dashboard = () => (
    <div className="flex h-screen bg-black text-white">
      <Sidebar
        user={user}
        sessions={sessions}
        currentSessionId={currentSessionId}
        onSelectSession={loadSession}
        onNewSession={startNewSession}
        onLogout={handleLogout}
        onRenameSession={renameSession}
        onDeleteSession={deleteSession}
      />
      <div className="flex-1 flex flex-col bg-black">
        <Header onNewChat={startNewSession} user={user} onToggleTheme={toggleTheme} theme={theme} />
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


