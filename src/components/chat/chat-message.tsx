'use client';

import React from 'react';
import { ChatMessage as ChatMessageType } from '@/types';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { User, Bot, ExternalLink, ThumbsUp, ThumbsDown, Copy, Check } from 'lucide-react';
import { formatRelativeTime, extractDomain, isOfficialEducationDomain } from '@/lib/utils';
import { MermaidChart } from './mermaid-chart';
import { SourceChip } from './source-chip';
import { CollegeCard } from './college-card';
import { ExamPill } from './exam-pill';
import { TrackCard } from './track-card';

interface ChatMessageProps {
  message: ChatMessageType;
  onFeedback?: (messageId: string, rating: 'up' | 'down') => void;
  onCopy?: (content: string) => void;
}

export function ChatMessage({ message, onFeedback, onCopy }: ChatMessageProps) {
  const [copied, setCopied] = React.useState(false);
  const [feedbackGiven, setFeedbackGiven] = React.useState<'up' | 'down' | null>(null);

  const handleCopy = () => {
    if (onCopy) {
      onCopy(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleFeedback = (rating: 'up' | 'down') => {
    if (onFeedback && !feedbackGiven) {
      onFeedback(message.id, rating);
      setFeedbackGiven(rating);
    }
  };

  if (message.role === 'user') {
    return (
      <div className="flex justify-end mb-4">
        <div className="flex items-start gap-3 max-w-3xl">
          <div className="chat-message user">
            <div className="whitespace-pre-wrap">{message.content}</div>
          </div>
          <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary flex items-center justify-center">
            <User className="w-4 h-4 text-primary-foreground" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-start mb-4">
      <div className="flex items-start gap-3 max-w-5xl w-full">
        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-secondary flex items-center justify-center">
          <Bot className="w-4 h-4 text-secondary-foreground" />
        </div>
        
        <div className="flex-1 space-y-4">
          {/* Loading state */}
          {message.loading && (
            <div className="chat-message assistant">
              <div className="flex items-center gap-2">
                <div className="loading-dots">Thinking</div>
              </div>
            </div>
          )}

          {/* Regular text content */}
          {message.content && !message.structured_data && !message.loading && (
            <div className="chat-message assistant">
              <div className="whitespace-pre-wrap">{message.content}</div>
            </div>
          )}

          {/* Structured career advice */}
          {message.structured_data && (
            <div className="space-y-4">
              {/* Summary */}
              <Card>
                <CardContent className="pt-6">
                  <h3 className="font-semibold text-lg mb-2">Career Guidance Summary</h3>
                  <p className="text-muted-foreground">{message.structured_data.summary}</p>
                  
                  {message.structured_data.insufficient_official_info && (
                    <div className="mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
                      <p className="text-sm text-yellow-800">
                        ⚠️ Limited official information available. Please verify details with official sources.
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Exams */}
              {message.structured_data.exams.length > 0 && (
                <Card>
                  <CardContent className="pt-6">
                    <h4 className="font-semibold mb-3">Relevant Entrance Exams</h4>
                    <div className="flex flex-wrap gap-2">
                      {message.structured_data.exams.map((exam, index) => (
                        <ExamPill key={index} exam={exam} />
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Career Tracks */}
              {message.structured_data.tracks.length > 0 && (
                <Card>
                  <CardContent className="pt-6">
                    <h4 className="font-semibold mb-3">Career Paths</h4>
                    <div className="grid gap-3">
                      {message.structured_data.tracks.map((track, index) => (
                        <TrackCard key={index} track={track} />
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* College Shortlist */}
              {message.structured_data.shortlist.length > 0 && (
                <Card>
                  <CardContent className="pt-6">
                    <h4 className="font-semibold mb-3">Recommended Colleges</h4>
                    <div className="grid gap-3">
                      {message.structured_data.shortlist.map((college, index) => (
                        <CollegeCard key={index} college={college} />
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Mermaid Flowchart */}
              {message.structured_data.flowchart_mermaid && (
                <Card>
                  <CardContent className="pt-6">
                    <h4 className="font-semibold mb-3">Career Path Flowchart</h4>
                    <MermaidChart chart={message.structured_data.flowchart_mermaid} />
                  </CardContent>
                </Card>
              )}

              {/* Sources */}
              {message.structured_data.sources.length > 0 && (
                <Card>
                  <CardContent className="pt-6">
                    <h4 className="font-semibold mb-3">Sources & References</h4>
                    <div className="flex flex-wrap gap-2">
                      {message.structured_data.sources.slice(0, 5).map((source, index) => (
                        <SourceChip key={index} source={source} />
                      ))}
                    </div>
                    <p className="text-xs text-muted-foreground mt-2">
                      Click sources to verify information. Official sources are marked with a checkmark.
                    </p>
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {/* Message actions */}
          {!message.loading && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span>{formatRelativeTime(message.timestamp)}</span>
              
              {/* Copy button */}
              <Button
                variant="ghost"
                size="sm"
                onClick={handleCopy}
                className="h-6 px-2 text-xs"
              >
                {copied ? (
                  <Check className="w-3 h-3" />
                ) : (
                  <Copy className="w-3 h-3" />
                )}
              </Button>

              {/* Feedback buttons for assistant messages */}
              {message.role === 'assistant' && (
                <>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleFeedback('up')}
                    disabled={feedbackGiven !== null}
                    className={`h-6 px-2 text-xs ${
                      feedbackGiven === 'up' ? 'text-green-600' : ''
                    }`}
                  >
                    <ThumbsUp className="w-3 h-3" />
                  </Button>
                  
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleFeedback('down')}
                    disabled={feedbackGiven !== null}
                    className={`h-6 px-2 text-xs ${
                      feedbackGiven === 'down' ? 'text-red-600' : ''
                    }`}
                  >
                    <ThumbsDown className="w-3 h-3" />
                  </Button>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
