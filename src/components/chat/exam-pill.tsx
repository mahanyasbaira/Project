'use client';

import React from 'react';
import { ExternalLink, Calendar } from 'lucide-react';

interface Exam {
  name: string;
  when?: string;
  official: string;
}

interface ExamPillProps {
  exam: Exam;
  className?: string;
}

export function ExamPill({ exam, className = '' }: ExamPillProps) {
  const handleClick = () => {
    window.open(exam.official, '_blank', 'noopener,noreferrer');
  };

  return (
    <button
      onClick={handleClick}
      className={`exam-pill ${className} group`}
      title={`${exam.name}${exam.when ? ` - ${exam.when}` : ''}`}
    >
      <div className="flex items-center gap-2">
        <span className="font-medium">{exam.name}</span>
        
        {exam.when && (
          <div className="flex items-center gap-1 text-xs opacity-75">
            <Calendar className="w-3 h-3" />
            <span>{exam.when}</span>
          </div>
        )}
        
        <ExternalLink className="w-3 h-3 opacity-50 group-hover:opacity-100 transition-opacity" />
      </div>
    </button>
  );
}
