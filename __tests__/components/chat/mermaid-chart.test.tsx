import { render, screen, waitFor } from '@testing-library/react';
import { MermaidChart, validateMermaidSyntax } from '@/components/chat/mermaid-chart';

// Mock mermaid library
jest.mock('mermaid', () => ({
  initialize: jest.fn(),
  render: jest.fn().mockResolvedValue({
    svg: '<svg><rect width="100" height="100"></rect></svg>',
  }),
}));

describe('MermaidChart', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render loading state initially', () => {
    render(<MermaidChart chart="flowchart TD\nA-->B" />);
    expect(screen.getByText('Rendering flowchart...')).toBeInTheDocument();
  });

  it('should render chart after loading', async () => {
    render(<MermaidChart chart="flowchart TD\nA-->B" />);
    
    await waitFor(() => {
      expect(screen.queryByText('Rendering flowchart...')).not.toBeInTheDocument();
    });

    // Check if the chart container exists
    const container = document.querySelector('.mermaid-container');
    expect(container).toBeInTheDocument();
  });

  it('should handle empty chart', () => {
    render(<MermaidChart chart="" />);
    expect(screen.getByText('Rendering flowchart...')).toBeInTheDocument();
  });

  it('should display error for invalid chart', async () => {
    const mermaid = require('mermaid');
    mermaid.render.mockRejectedValueOnce(new Error('Invalid syntax'));

    render(<MermaidChart chart="invalid chart syntax" />);
    
    await waitFor(() => {
      expect(screen.getByText('⚠️ Flowchart Error')).toBeInTheDocument();
    });
  });

  it('should apply custom className', () => {
    render(<MermaidChart chart="flowchart TD\nA-->B" className="custom-class" />);
    const container = document.querySelector('.custom-class');
    expect(container).toBeInTheDocument();
  });
});

describe('validateMermaidSyntax', () => {
  it('should validate correct flowchart syntax', () => {
    const validChart = `flowchart TD
      A[Start] --> B{Decision}
      B --> C[End]`;
    
    const result = validateMermaidSyntax(validChart);
    expect(result.valid).toBe(true);
    expect(result.error).toBeUndefined();
  });

  it('should reject empty chart', () => {
    const result = validateMermaidSyntax('');
    expect(result.valid).toBe(false);
    expect(result.error).toBe('Empty chart definition');
  });

  it('should reject chart without flowchart declaration', () => {
    const invalidChart = `A --> B`;
    const result = validateMermaidSyntax(invalidChart);
    expect(result.valid).toBe(false);
    expect(result.error).toBe('Missing flowchart declaration (e.g., "flowchart TD")');
  });

  it('should reject chart without nodes', () => {
    const invalidChart = `flowchart TD`;
    const result = validateMermaidSyntax(invalidChart);
    expect(result.valid).toBe(false);
    expect(result.error).toBe('No nodes found in flowchart');
  });

  it('should reject chart without connections', () => {
    const invalidChart = `flowchart TD
      A[Node A]
      B[Node B]`;
    const result = validateMermaidSyntax(invalidChart);
    expect(result.valid).toBe(false);
    expect(result.error).toBe('No connections found in flowchart');
  });

  it('should validate different flowchart directions', () => {
    const directions = ['TD', 'TB', 'BT', 'RL', 'LR'];
    
    directions.forEach(direction => {
      const chart = `flowchart ${direction}
        A[Start] --> B[End]`;
      const result = validateMermaidSyntax(chart);
      expect(result.valid).toBe(true);
    });
  });

  it('should validate different node types', () => {
    const chart = `flowchart TD
      A[Rectangle] --> B(Rounded)
      B --> C{Diamond}
      C --> D((Circle))`;
    
    const result = validateMermaidSyntax(chart);
    expect(result.valid).toBe(true);
  });
});
