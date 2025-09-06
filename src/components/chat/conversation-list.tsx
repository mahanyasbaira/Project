'use client';

import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { MessageSquare, Trash2, Plus, Clock } from 'lucide-react';
import { Conversation } from '@/types';
import { formatRelativeTime, truncateText } from '@/lib/utils';

interface ConversationListProps {
  conversations: Conversation[];
  activeConversationId?: string;
  onSelectConversation: (conversationId: string) => void;
  onDeleteConversation: (conversationId: string) => void;
  onNewConversation: () => void;
  className?: string;
}

export function ConversationList({
  conversations,
  activeConversationId,
  onSelectConversation,
  onDeleteConversation,
  onNewConversation,
  className = ''
}: ConversationListProps) {
  return (
    <div className={`sidebar ${className}`}>
      {/* Header */}
      <div className="p-4 border-b">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-lg">Career Copilot</h2>
          <Button
            onClick={onNewConversation}
            size="sm"
            className="h-8 w-8"
            title="New conversation"
          >
            <Plus className="w-4 h-4" />
          </Button>
        </div>
        <p className="text-sm text-muted-foreground">
          Your AI-powered career guidance assistant
        </p>
      </div>

      {/* Conversations */}
      <div className="flex-1 overflow-y-auto scrollbar-thin">
        {conversations.length === 0 ? (
          <div className="p-4 text-center">
            <MessageSquare className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">
              No conversations yet
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Start by asking about your career path
            </p>
          </div>
        ) : (
          <div className="p-2 space-y-2">
            {conversations.map((conversation) => (
              <ConversationItem
                key={conversation.id}
                conversation={conversation}
                isActive={conversation.id === activeConversationId}
                onSelect={() => onSelectConversation(conversation.id)}
                onDelete={() => onDeleteConversation(conversation.id)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="p-4 border-t text-xs text-muted-foreground">
        <p>Made with ❤️ for Indian students</p>
        <p className="mt-1">
          Sources: NIRF, NTA, AICTE & official colleges
        </p>
      </div>
    </div>
  );
}

interface ConversationItemProps {
  conversation: Conversation;
  isActive: boolean;
  onSelect: () => void;
  onDelete: () => void;
}

function ConversationItem({ 
  conversation, 
  isActive, 
  onSelect, 
  onDelete 
}: ConversationItemProps) {
  const [showDeleteConfirm, setShowDeleteConfirm] = React.useState(false);
  
  const lastMessage = conversation.messages[conversation.messages.length - 1];
  const messageCount = conversation.messages.length;
  const hasStructuredData = conversation.messages.some(m => m.structured_data);

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (showDeleteConfirm) {
      onDelete();
      setShowDeleteConfirm(false);
    } else {
      setShowDeleteConfirm(true);
      // Auto-cancel delete confirmation after 3 seconds
      setTimeout(() => setShowDeleteConfirm(false), 3000);
    }
  };

  return (
    <Card 
      className={`cursor-pointer transition-colors hover:bg-accent/50 ${
        isActive ? 'ring-2 ring-primary bg-accent' : ''
      }`}
      onClick={onSelect}
    >
      <CardContent className="p-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <h3 className="font-medium text-sm mb-1 truncate">
              {conversation.title}
            </h3>
            
            {lastMessage && (
              <p className="text-xs text-muted-foreground mb-2 line-clamp-2">
                {truncateText(lastMessage.content, 80)}
              </p>
            )}
            
            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <Clock className="w-3 h-3" />
                <span>{formatRelativeTime(conversation.updated_at)}</span>
              </div>
              
              <Badge variant="secondary" className="text-xs h-4">
                {messageCount} messages
              </Badge>
              
              {hasStructuredData && (
                <Badge variant="outline" className="text-xs h-4">
                  📊 Analysis
                </Badge>
              )}
            </div>
          </div>
          
          <Button
            variant="ghost"
            size="sm"
            onClick={handleDelete}
            className={`h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity ${
              showDeleteConfirm ? 'text-destructive' : ''
            }`}
            title={showDeleteConfirm ? 'Click again to confirm' : 'Delete conversation'}
          >
            <Trash2 className="w-3 h-3" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

// Empty state component
export function EmptyConversationState({ onNewConversation }: { onNewConversation: () => void }) {
  return (
    <div className="flex-1 flex items-center justify-center p-8">
      <div className="text-center max-w-md">
        <MessageSquare className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
        <h3 className="text-xl font-semibold mb-2">Welcome to Career Copilot</h3>
        <p className="text-muted-foreground mb-6">
          Get personalized career guidance based on official Indian education sources. 
          Ask about colleges, exams, career paths, and more.
        </p>
        <Button onClick={onNewConversation} className="mb-4">
          Start Your Career Journey
        </Button>
        <div className="text-sm text-muted-foreground">
          <p>Try asking:</p>
          <ul className="mt-2 space-y-1">
            <li>"I finished 12th Science, want to become a Data Scientist"</li>
            <li>"Best engineering colleges in South India"</li>
            <li>"Medical vs Engineering - which is better?"</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
