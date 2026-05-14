import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { api } from '../utils/api';
import { useAuth } from './AuthContext';

const WorkspaceContext = createContext();

export const useWorkspace = () => useContext(WorkspaceContext);

export const WorkspaceProvider = ({ children }) => {
  const { currentUser } = useAuth();
  
  const [files, setFiles] = useState({ uploaded: [], cleaned: [] });
  const [messages, setMessages] = useState([]);
  const [graphs, setGraphs] = useState([]);
  const [codeSnippets, setCodeSnippets] = useState([]);
  const [insights, setInsights] = useState([]);
  const [conclusions, setConclusions] = useState("");
  const [qaPairs, setQaPairs] = useState([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchFiles = useCallback(async () => {
    if (!currentUser) return;
    try {
      const data = await api.get('/api/workspace/files');
      setFiles(data);
    } catch (err) {
      console.error("Error fetching files", err);
    }
  }, [currentUser]);

  const fetchGraphs = useCallback(async () => {
    if (!currentUser) return;
    try {
      const data = await api.get('/api/workspace/graphs');
      setGraphs(data.graphs || []);
    } catch (err) {
      console.error("Error fetching graphs", err);
    }
  }, [currentUser]);

  useEffect(() => {
    if (currentUser) {
      fetchFiles();
      fetchGraphs();
    } else {
      // Clear state on logout
      setFiles({ uploaded: [], cleaned: [] });
      setMessages([]);
      setGraphs([]);
      setCodeSnippets([]);
      setInsights([]);
      setConclusions("");
      setQaPairs([]);
    }
  }, [currentUser, fetchFiles, fetchGraphs]);

  // Poll for newly created files (e.g. cleaned datasets) while the AI is analyzing
  useEffect(() => {
    let interval;
    if (chatLoading && currentUser) {
      interval = setInterval(() => {
        fetchFiles();
      }, 2000);
    }
    return () => clearInterval(interval);
  }, [chatLoading, currentUser, fetchFiles]);

  const uploadFile = async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    
    setUploadLoading(true);
    setError(null);
    try {
      await api.post('/api/workspace/upload', formData);
      await fetchFiles();
      return true; // indicate success
    } catch (err) {
      setError(err.message);
      return false; // indicate failure
    } finally {
      setUploadLoading(false);
    }
  };

  const deleteFile = async (filename, type = null) => {
    try {
      const url = type ? `/api/workspace/files/${filename}?type=${type}` : `/api/workspace/files/${filename}`;
      await api.delete(url);
      await fetchFiles();
    } catch (err) {
      console.error("Error deleting file", err);
    }
  };

  const downloadFile = (filename) => {
    api.download(`/api/workspace/files/${filename}/download`, filename);
  };

  const sendMessage = async (message, reset = false) => {
    setChatLoading(true);
    setError(null);
    
    // Optimistic UI update
    const userMsg = { role: 'user', content: message };
    setMessages(prev => [...prev, userMsg]);

    try {
      const data = await api.post('/api/workspace/chat', { 
        message, 
        session_reset: reset 
      });
      
      setMessages(data.messages || []);
      
      if (data.generated_graphs?.length > 0) {
        setGraphs(prev => [...new Set([...prev, ...data.generated_graphs])]);
      }
      
      if (data.insights?.length > 0) setInsights(data.insights);
      if (data.conclusions) setConclusions(data.conclusions);
      if (data.qa_pairs?.length > 0) setQaPairs(data.qa_pairs);
      if (data.generated_code?.length > 0) {
        setCodeSnippets(prev => [...prev, ...data.generated_code]);
      }
      if (data.cleaned_files?.length > 0) {
        await fetchFiles();
      }
      
      if (data.error) {
        setError(data.error);
      }
      
    } catch (err) {
      setError(err.message);
      // Remove optimistic message on hard failure
      setMessages(prev => prev.filter(m => m !== userMsg));
    } finally {
      setChatLoading(false);
    }
  };

  const resetSession = async () => {
    try {
      await api.post('/api/workspace/reset', {});
      setMessages([]);
      setGraphs([]);
      setCodeSnippets([]);
      setInsights([]);
      setConclusions("");
      setQaPairs([]);
    } catch (err) {
      console.error("Error resetting session", err);
    }
  };

  const value = {
    files,
    messages,
    graphs,
    codeSnippets,
    insights,
    conclusions,
    qaPairs,
    chatLoading,
    uploadLoading,
    error,
    uploadFile,
    deleteFile,
    downloadFile,
    sendMessage,
    resetSession,
    clearError: () => setError(null)
  };

  return (
    <WorkspaceContext.Provider value={value}>
      {children}
    </WorkspaceContext.Provider>
  );
};
