'use client';

import React from 'react';
import { ExternalLink, CheckCircle } from 'lucide-react';
import { extractDomain, isOfficialEducationDomain } from '@/lib/utils';

interface Source {
  url: string;
  title?: string;
  snippet?: string;
  label?: string;
  year?: string;
}

interface SourceChipProps {
  source: Source;
  className?: string;
}

export function SourceChip({ source, className = '' }: SourceChipProps) {
  const domain = extractDomain(source.url);
  const isOfficial = isOfficialEducationDomain(source.url);
  
  const handleClick = () => {
    window.open(source.url, '_blank', 'noopener,noreferrer');
  };

  return (
    <button
      onClick={handleClick}
      className={`source-chip ${className} group`}
      title={source.snippet || source.title || source.url}
    >
      <div className="flex items-center gap-1.5">
        {isOfficial && (
          <CheckCircle className="w-3 h-3 text-green-600" />
        )}
        
        <span className="font-medium">
          {source.label || domain || 'Source'}
        </span>
        
        {source.year && (
          <span className="text-xs opacity-75">
            {source.year}
          </span>
        )}
        
        <ExternalLink className="w-3 h-3 opacity-50 group-hover:opacity-100 transition-opacity" />
      </div>
    </button>
  );
}
