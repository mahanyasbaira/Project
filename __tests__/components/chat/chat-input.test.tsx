import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ChatInput, QuickSuggestions, generateContextSuggestions } from '@/components/chat/chat-input';

describe('ChatInput', () => {
  const mockOnSendMessage = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render input field and send button', () => {
    render(<ChatInput onSendMessage={mockOnSendMessage} />);
    
    expect(screen.getByPlaceholderText(/Ask about your career path/)).toBeInTheDocument();
    expect(screen.getByRole('button')).toBeInTheDocument();
  });

  it('should call onSendMessage when form is submitted', async () => {
    const user = userEvent.setup();
    render(<ChatInput onSendMessage={mockOnSendMessage} />);
    
    const input = screen.getByPlaceholderText(/Ask about your career path/);
    const button = screen.getByRole('button');
    
    await user.type(input, 'I want to study engineering');
    await user.click(button);
    
    expect(mockOnSendMessage).toHaveBeenCalledWith('I want to study engineering');
  });

  it('should call onSendMessage when Enter is pressed', async () => {
    const user = userEvent.setup();
    render(<ChatInput onSendMessage={mockOnSendMessage} />);
    
    const input = screen.getByPlaceholderText(/Ask about your career path/);
    
    await user.type(input, 'Test message');
    await user.keyboard('{Enter}');
    
    expect(mockOnSendMessage).toHaveBeenCalledWith('Test message');
  });

  it('should not submit when Shift+Enter is pressed', async () => {
    const user = userEvent.setup();
    render(<ChatInput onSendMessage={mockOnSendMessage} />);
    
    const input = screen.getByPlaceholderText(/Ask about your career path/);
    
    await user.type(input, 'Test message');
    await user.keyboard('{Shift>}{Enter}{/Shift}');
    
    expect(mockOnSendMessage).not.toHaveBeenCalled();
  });

  it('should clear input after sending message', async () => {
    const user = userEvent.setup();
    render(<ChatInput onSendMessage={mockOnSendMessage} />);
    
    const input = screen.getByPlaceholderText(/Ask about your career path/) as HTMLTextAreaElement;
    
    await user.type(input, 'Test message');
    await user.keyboard('{Enter}');
    
    expect(input.value).toBe('');
  });

  it('should disable input when disabled prop is true', () => {
    render(<ChatInput onSendMessage={mockOnSendMessage} disabled={true} />);
    
    const input = screen.getByPlaceholderText(/Ask about your career path/);
    const button = screen.getByRole('button');
    
    expect(input).toBeDisabled();
    expect(button).toBeDisabled();
  });

  it('should not submit empty or whitespace-only messages', async () => {
    const user = userEvent.setup();
    render(<ChatInput onSendMessage={mockOnSendMessage} />);
    
    const input = screen.getByPlaceholderText(/Ask about your career path/);
    
    // Try empty message
    await user.click(screen.getByRole('button'));
    expect(mockOnSendMessage).not.toHaveBeenCalled();
    
    // Try whitespace-only message
    await user.type(input, '   ');
    await user.keyboard('{Enter}');
    expect(mockOnSendMessage).not.toHaveBeenCalled();
  });

  it('should show loading spinner when disabled', () => {
    render(<ChatInput onSendMessage={mockOnSendMessage} disabled={true} />);
    
    // The loading spinner should be present when disabled
    expect(document.querySelector('.animate-spin')).toBeInTheDocument();
  });
});

describe('QuickSuggestions', () => {
  const mockOnSuggestionClick = jest.fn();
  const suggestions = [
    'Best engineering colleges',
    'Medical vs Engineering',
    'MBA after B.Tech',
  ];

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render suggestion buttons', () => {
    render(
      <QuickSuggestions 
        suggestions={suggestions} 
        onSuggestionClick={mockOnSuggestionClick} 
      />
    );
    
    suggestions.forEach(suggestion => {
      expect(screen.getByText(suggestion)).toBeInTheDocument();
    });
  });

  it('should call onSuggestionClick when button is clicked', async () => {
    const user = userEvent.setup();
    render(
      <QuickSuggestions 
        suggestions={suggestions} 
        onSuggestionClick={mockOnSuggestionClick} 
      />
    );
    
    await user.click(screen.getByText('Best engineering colleges'));
    
    expect(mockOnSuggestionClick).toHaveBeenCalledWith('Best engineering colleges');
  });

  it('should disable buttons when disabled prop is true', () => {
    render(
      <QuickSuggestions 
        suggestions={suggestions} 
        onSuggestionClick={mockOnSuggestionClick} 
        disabled={true}
      />
    );
    
    suggestions.forEach(suggestion => {
      expect(screen.getByText(suggestion)).toBeDisabled();
    });
  });

  it('should not render when suggestions array is empty', () => {
    render(
      <QuickSuggestions 
        suggestions={[]} 
        onSuggestionClick={mockOnSuggestionClick} 
      />
    );
    
    expect(screen.queryByText('Quick suggestions:')).not.toBeInTheDocument();
  });
});

describe('generateContextSuggestions', () => {
  it('should generate location-based suggestions', () => {
    const userProfile = { location: 'Mumbai' };
    const suggestions = generateContextSuggestions(userProfile);
    
    expect(suggestions).toContain('Best colleges in Mumbai');
  });

  it('should generate budget-based suggestions for low budget', () => {
    const userProfile = { budget: 'low' };
    const suggestions = generateContextSuggestions(userProfile);
    
    expect(suggestions).toContain('Affordable engineering colleges');
    expect(suggestions).toContain('Scholarship opportunities');
  });

  it('should generate budget-based suggestions for high budget', () => {
    const userProfile = { budget: 'high' };
    const suggestions = generateContextSuggestions(userProfile);
    
    expect(suggestions).toContain('Top private universities');
    expect(suggestions).toContain('International education options');
  });

  it('should include generic suggestions', () => {
    const suggestions = generateContextSuggestions();
    
    expect(suggestions).toContain('Compare IIT vs NIT');
    expect(suggestions).toContain('Career after Arts stream');
  });

  it('should limit suggestions to 4', () => {
    const userProfile = { location: 'Delhi', budget: 'high' };
    const suggestions = generateContextSuggestions(userProfile);
    
    expect(suggestions).toHaveLength(4);
  });
});
