'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Send, Loader2 } from 'lucide-react';

interface ChatInputProps {
  onSendMessage: (message: string) => void;
  disabled?: boolean;
  placeholder?: string;
}

export function ChatInput({ 
  onSendMessage, 
  disabled = false, 
  placeholder = "Ask about your career path... (e.g., 'I finished 12th Science, want to become a Data Scientist')" 
}: ChatInputProps) {
  const [message, setMessage] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (message.trim() && !disabled) {
      onSendMessage(message.trim());
      setMessage('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [message]);

  return (
    <form onSubmit={handleSubmit} className="flex gap-2 p-4 border-t bg-background">
      <div className="flex-1 relative">
        <Textarea
          ref={textareaRef}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={disabled}
          className="chat-input min-h-[60px] max-h-[200px] resize-none pr-12"
          rows={1}
        />
        
        <Button
          type="submit"
          size="icon"
          disabled={!message.trim() || disabled}
          className="absolute right-2 bottom-2 h-8 w-8"
        >
          {disabled ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Send className="w-4 h-4" />
          )}
        </Button>
      </div>
    </form>
  );
}

// Quick suggestion buttons
interface QuickSuggestionsProps {
  suggestions: string[];
  onSuggestionClick: (suggestion: string) => void;
  disabled?: boolean;
}

export function QuickSuggestions({ 
  suggestions, 
  onSuggestionClick, 
  disabled = false 
}: QuickSuggestionsProps) {
  if (suggestions.length === 0) return null;

  return (
    <div className="p-4 border-t bg-muted/50">
      <p className="text-sm text-muted-foreground mb-2">Quick suggestions:</p>
      <div className="flex flex-wrap gap-2">
        {suggestions.map((suggestion, index) => (
          <Button
            key={index}
            variant="outline"
            size="sm"
            onClick={() => onSuggestionClick(suggestion)}
            disabled={disabled}
            className="text-xs h-7"
          >
            {suggestion}
          </Button>
        ))}
      </div>
    </div>
  );
}

// Default suggestions for new users
export const DEFAULT_SUGGESTIONS = [
  "I finished 12th Science, want to become a Data Scientist",
  "Best engineering colleges in South India",
  "Medical vs Engineering - which is better?",
  "MBA after B.Tech - career path",
  "Low-cost options for computer science",
];

// Context-aware suggestions based on user profile
export function generateContextSuggestions(userProfile?: any): string[] {
  const suggestions = [];
  
  if (userProfile?.location) {
    suggestions.push(`Best colleges in ${userProfile.location}`);
  }
  
  if (userProfile?.budget === 'low') {
    suggestions.push("Affordable engineering colleges");
    suggestions.push("Scholarship opportunities");
  }
  
  if (userProfile?.budget === 'high') {
    suggestions.push("Top private universities");
    suggestions.push("International education options");
  }
  
  // Add some generic ones
  suggestions.push("Compare IIT vs NIT");
  suggestions.push("Career after Arts stream");
  
  return suggestions.slice(0, 4);
}
