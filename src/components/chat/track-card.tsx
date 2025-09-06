'use client';

import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { GraduationCap, ArrowRight } from 'lucide-react';

interface Track {
  name: string;
  entrance: string;
  why: string;
}

interface TrackCardProps {
  track: Track;
  className?: string;
}

export function TrackCard({ track, className = '' }: TrackCardProps) {
  return (
    <Card className={`career-card ${className}`}>
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
            <GraduationCap className="w-4 h-4 text-primary" />
          </div>
          
          <div className="flex-1 min-w-0">
            <h4 className="font-semibold text-base mb-1">
              {track.name}
            </h4>
            
            <div className="flex items-center gap-2 mb-2">
              <Badge variant="outline" className="text-xs">
                {track.entrance}
              </Badge>
            </div>
            
            <p className="text-sm text-muted-foreground">
              {track.why}
            </p>
          </div>
          
          <ArrowRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
        </div>
      </CardContent>
    </Card>
  );
}
