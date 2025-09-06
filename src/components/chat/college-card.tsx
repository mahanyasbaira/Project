'use client';

import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ExternalLink, Award, CheckCircle } from 'lucide-react';
import { isOfficialEducationDomain } from '@/lib/utils';

interface College {
  college: string;
  program: string;
  source: string;
  url: string;
  rank?: number;
}

interface CollegeCardProps {
  college: College;
  className?: string;
}

export function CollegeCard({ college, className = '' }: CollegeCardProps) {
  const isOfficial = isOfficialEducationDomain(college.url);
  
  const handleVisit = () => {
    window.open(college.url, '_blank', 'noopener,noreferrer');
  };

  return (
    <Card className={`career-card cursor-pointer ${className}`} onClick={handleVisit}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h4 className="font-semibold text-base truncate">
                {college.college}
              </h4>
              {isOfficial && (
                <CheckCircle className="w-4 h-4 text-green-600 flex-shrink-0" title="Official source" />
              )}
            </div>
            
            <p className="text-sm text-muted-foreground mb-2">
              {college.program}
            </p>
            
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="secondary" className="text-xs">
                {college.source}
              </Badge>
              
              {college.rank && (
                <Badge variant="outline" className="text-xs flex items-center gap-1">
                  <Award className="w-3 h-3" />
                  Rank {college.rank}
                </Badge>
              )}
            </div>
          </div>
          
          <ExternalLink className="w-4 h-4 text-muted-foreground flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
        </div>
      </CardContent>
    </Card>
  );
}
