'use client';

import React, { useEffect, useRef } from 'react';
import mermaid from 'mermaid';

interface MermaidChartProps {
  chart: string;
  className?: string;
}

export function MermaidChart({ chart, className = '' }: MermaidChartProps) {
  const chartRef = useRef<HTMLDivElement>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);

  useEffect(() => {
    const renderChart = async () => {
      if (!chartRef.current || !chart) return;

      try {
        setIsLoading(true);
        setError(null);

        // Initialize mermaid with configuration
        mermaid.initialize({
          startOnLoad: true,
          theme: 'default',
          securityLevel: 'loose',
          flowchart: {
            useMaxWidth: true,
            htmlLabels: true,
            curve: 'basis',
          },
          themeVariables: {
            primaryColor: '#3b82f6',
            primaryTextColor: '#1f2937',
            primaryBorderColor: '#1d4ed8',
            lineColor: '#6b7280',
            secondaryColor: '#f3f4f6',
            tertiaryColor: '#ffffff',
          },
        });

        // Clear previous content
        chartRef.current.innerHTML = '';

        // Generate unique ID for this chart
        const id = `mermaid-chart-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

        // Render the chart
        const { svg } = await mermaid.render(id, chart);
        
        if (chartRef.current) {
          chartRef.current.innerHTML = svg;
        }

        setIsLoading(false);
      } catch (err: any) {
        console.error('Mermaid rendering error:', err);
        setError(err.message || 'Failed to render flowchart');
        setIsLoading(false);
      }
    };

    renderChart();
  }, [chart]);

  if (isLoading) {
    return (
      <div className={`mermaid-container ${className}`}>
        <div className="flex items-center justify-center h-32">
          <div className="flex items-center gap-2 text-muted-foreground">
            <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
            <span>Rendering flowchart...</span>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`mermaid-container ${className}`}>
        <div className="flex flex-col items-center justify-center h-32 text-center">
          <div className="text-destructive mb-2">⚠️ Flowchart Error</div>
          <p className="text-sm text-muted-foreground">{error}</p>
          <details className="mt-2 text-xs">
            <summary className="cursor-pointer text-muted-foreground hover:text-foreground">
              Show chart code
            </summary>
            <pre className="mt-2 p-2 bg-muted rounded text-left overflow-auto max-w-full">
              {chart}
            </pre>
          </details>
        </div>
      </div>
    );
  }

  return (
    <div className={`mermaid-container ${className}`}>
      <div 
        ref={chartRef} 
        className="flex justify-center items-center min-h-[200px]"
      />
    </div>
  );
}

// Utility function to validate Mermaid syntax
export function validateMermaidSyntax(chart: string): { valid: boolean; error?: string } {
  if (!chart || chart.trim().length === 0) {
    return { valid: false, error: 'Empty chart definition' };
  }

  // Basic syntax checks
  const hasFlowchartDeclaration = /^(flowchart|graph)\s+(TD|TB|BT|RL|LR)/m.test(chart);
  if (!hasFlowchartDeclaration) {
    return { valid: false, error: 'Missing flowchart declaration (e.g., "flowchart TD")' };
  }

  const hasNodes = /\w+\[.*?\]|\w+\(.*?\)|\w+\{.*?\}/.test(chart);
  if (!hasNodes) {
    return { valid: false, error: 'No nodes found in flowchart' };
  }

  const hasConnections = /-->|---/.test(chart);
  if (!hasConnections) {
    return { valid: false, error: 'No connections found in flowchart' };
  }

  return { valid: true };
}
