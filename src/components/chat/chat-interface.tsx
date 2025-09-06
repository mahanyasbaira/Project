'use client';

import React, { useState, useEffect, useRef } from 'react';
import { ChatMessage } from './chat-message';
import { ChatInput, QuickSuggestions, DEFAULT_SUGGESTIONS } from './chat-input';
import { ConversationList, EmptyConversationState } from './conversation-list';
import { ChatMessage as ChatMessageType, Conversation, Answer } from '@/types';
import { generateId } from '@/lib/utils';

export function ChatInterface() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const activeConversation = conversations.find(c => c.id === activeConversationId);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConversation?.messages]);

  // Load conversations from localStorage on mount
  useEffect(() => {
    const savedConversations = localStorage.getItem('career-copilot-conversations');
    if (savedConversations) {
      try {
        const parsed = JSON.parse(savedConversations);
        setConversations(parsed);
        if (parsed.length > 0) {
          setActiveConversationId(parsed[0].id);
        }
      } catch (error) {
        console.error('Failed to load conversations:', error);
      }
    }
  }, []);

  // Save conversations to localStorage whenever they change
  useEffect(() => {
    if (conversations.length > 0) {
      localStorage.setItem('career-copilot-conversations', JSON.stringify(conversations));
    }
  }, [conversations]);

  const createNewConversation = (title?: string): Conversation => {
    const newConversation: Conversation = {
      id: generateId(),
      title: title || 'New Career Discussion',
      messages: [],
      created_at: new Date(),
      updated_at: new Date(),
    };
    return newConversation;
  };

  const handleNewConversation = () => {
    const newConversation = createNewConversation();
    setConversations(prev => [newConversation, ...prev]);
    setActiveConversationId(newConversation.id);
    setIsMobileMenuOpen(false);
  };

  const handleSelectConversation = (conversationId: string) => {
    setActiveConversationId(conversationId);
    setIsMobileMenuOpen(false);
  };

  const handleDeleteConversation = (conversationId: string) => {
    setConversations(prev => prev.filter(c => c.id !== conversationId));
    if (activeConversationId === conversationId) {
      const remaining = conversations.filter(c => c.id !== conversationId);
      setActiveConversationId(remaining.length > 0 ? remaining[0].id : null);
    }
  };

  const updateConversation = (conversationId: string, updates: Partial<Conversation>) => {
    setConversations(prev => prev.map(c => 
      c.id === conversationId 
        ? { ...c, ...updates, updated_at: new Date() }
        : c
    ));
  };

  const addMessage = (conversationId: string, message: ChatMessageType) => {
    updateConversation(conversationId, {
      messages: [...(activeConversation?.messages || []), message]
    });
  };

  const updateMessage = (conversationId: string, messageId: string, updates: Partial<ChatMessageType>) => {
    updateConversation(conversationId, {
      messages: activeConversation?.messages.map(m => 
        m.id === messageId ? { ...m, ...updates } : m
      ) || []
    });
  };

  const generateConversationTitle = (firstMessage: string): string => {
    // Extract key terms to create a meaningful title
    const words = firstMessage.toLowerCase().split(' ');
    const keywords = ['engineering', 'medical', 'data science', 'mba', 'college', 'career'];
    
    const foundKeywords = keywords.filter(keyword => 
      words.some(word => word.includes(keyword))
    );
    
    if (foundKeywords.length > 0) {
      return `${foundKeywords[0]} guidance`.replace(/^\w/, c => c.toUpperCase());
    }
    
    // Fallback to first few words
    return firstMessage.split(' ').slice(0, 4).join(' ') + '...';
  };

  const handleSendMessage = async (content: string) => {
    if (!content.trim() || isLoading) return;

    let conversationId = activeConversationId;
    
    // Create new conversation if none exists
    if (!conversationId) {
      const newConversation = createNewConversation(generateConversationTitle(content));
      setConversations(prev => [newConversation, ...prev]);
      conversationId = newConversation.id;
      setActiveConversationId(conversationId);
    }

    // Add user message
    const userMessage: ChatMessageType = {
      id: generateId(),
      role: 'user',
      content,
      timestamp: new Date(),
    };

    addMessage(conversationId, userMessage);

    // Add loading assistant message
    const assistantMessageId = generateId();
    const loadingMessage: ChatMessageType = {
      id: assistantMessageId,
      role: 'assistant',
      content: '',
      timestamp: new Date(),
      loading: true,
    };

    addMessage(conversationId, loadingMessage);
    setIsLoading(true);

    try {
      // Get user ID (generate anonymous ID if needed)
      const userId = localStorage.getItem('career-copilot-user-id') || 
        (() => {
          const id = `anon-${generateId()}`;
          localStorage.setItem('career-copilot-user-id', id);
          return id;
        })();

      // Call the API
      const response = await fetch('/api/answer', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prompt: content,
          user: {
            id: userId,
            location: localStorage.getItem('user-location') || undefined,
            budget: localStorage.getItem('user-budget') || undefined,
          },
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to get response');
      }

      // Update the loading message with the actual response
      updateMessage(conversationId, assistantMessageId, {
        content: data.data.raw_text || 'Here\'s your career guidance:',
        structured_data: data.data as Answer,
        loading: false,
      });

      // Update conversation title if this was the first message
      if (activeConversation?.messages.length === 0) {
        updateConversation(conversationId, {
          title: generateConversationTitle(content)
        });
      }

    } catch (error: any) {
      console.error('Failed to send message:', error);
      
      // Update loading message with error
      updateMessage(conversationId, assistantMessageId, {
        content: `Sorry, I encountered an error: ${error.message}. Please try again.`,
        loading: false,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleFeedback = async (messageId: string, rating: 'up' | 'down') => {
    try {
      // Find the message to get the answer ID
      const message = activeConversation?.messages.find(m => m.id === messageId);
      if (!message?.structured_data) return;

      // In a real implementation, you'd extract the answer_id from the API response
      // For now, we'll use the message ID as a placeholder
      const answerId = message.id;

      await fetch('/api/feedback', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          answer_id: answerId,
          rating,
          user_id: localStorage.getItem('career-copilot-user-id'),
        }),
      });

      console.log(`Feedback ${rating} recorded for message ${messageId}`);
    } catch (error) {
      console.error('Failed to record feedback:', error);
    }
  };

  const handleCopy = async (content: string) => {
    try {
      await navigator.clipboard.writeText(content);
    } catch (error) {
      console.error('Failed to copy text:', error);
    }
  };

  const handleSuggestionClick = (suggestion: string) => {
    handleSendMessage(suggestion);
  };

  return (
    <div className="flex h-screen bg-background">
      {/* Mobile menu backdrop */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div className={`${
        isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
      } md:translate-x-0 fixed md:relative z-50 transition-transform duration-300 ease-in-out`}>
        <ConversationList
          conversations={conversations}
          activeConversationId={activeConversationId}
          onSelectConversation={handleSelectConversation}
          onDeleteConversation={handleDeleteConversation}
          onNewConversation={handleNewConversation}
        />
      </div>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile header */}
        <div className="md:hidden flex items-center justify-between p-4 border-b">
          <button
            onClick={() => setIsMobileMenuOpen(true)}
            className="p-2 hover:bg-accent rounded-md"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <h1 className="font-semibold">Career Copilot</h1>
          <div className="w-9" /> {/* Spacer */}
        </div>

        {activeConversation ? (
          <>
            {/* Messages */}
            <div className="flex-1 overflow-y-auto scrollbar-thin p-4">
              <div className="max-w-4xl mx-auto space-y-4">
                {activeConversation.messages.map((message) => (
                  <ChatMessage
                    key={message.id}
                    message={message}
                    onFeedback={handleFeedback}
                    onCopy={handleCopy}
                  />
                ))}
                <div ref={messagesEndRef} />
              </div>
            </div>

            {/* Quick suggestions (show only for new conversations) */}
            {activeConversation.messages.length === 0 && (
              <QuickSuggestions
                suggestions={DEFAULT_SUGGESTIONS}
                onSuggestionClick={handleSuggestionClick}
                disabled={isLoading}
              />
            )}

            {/* Input */}
            <ChatInput
              onSendMessage={handleSendMessage}
              disabled={isLoading}
            />
          </>
        ) : (
          <EmptyConversationState onNewConversation={handleNewConversation} />
        )}
      </div>
    </div>
  );
}
