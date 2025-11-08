import { useState, useEffect, useRef } from 'react'
import { Client } from '@langchain/langgraph-sdk'

/**
 * ChatMessage Component
 * 
 * Purpose: Renders a single message bubble in the chat interface
 * 
 * Props:
 * - message: Object containing { id, content, sender, timestamp, metadata }
 * 
 * Features:
 * - Different styling for user vs agent messages
 * - User messages: right-aligned, blue background
 * - Agent messages: left-aligned, white background with border
 * - Displays formatted timestamp
 * - Supports multi-line content
 */
function ChatMessage({ message }) {
  // Destructure message properties for easier access
  const { content, sender, timestamp } = message;
  
  // Determine if this message is from the user
  const isUser = sender === 'user';
  
  // Helper function to format timestamp into readable time
  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', { 
      hour: 'numeric', 
      minute: '2-digit' 
    });
  };
  
  // Conditional styling based on sender
  // Container: Controls message alignment (left or right)
  const containerClasses = isUser 
    ? 'flex justify-end mb-4'      // Right-aligned for user
    : 'flex justify-start mb-4';   // Left-aligned for agent
  
  // Bubble: The actual message box styling
  const bubbleClasses = isUser
    ? 'max-w-[75%] rounded-2xl px-4 py-3 bg-blue-600 text-white shadow-md'
    : 'max-w-[75%] rounded-2xl px-4 py-3 bg-white text-gray-800 border border-gray-200 shadow-sm';
  
  return (
    <div className={containerClasses}>
      <div className={bubbleClasses}>
        {/* Message content - preserves line breaks with whitespace-pre-wrap */}
        <p className="text-sm whitespace-pre-wrap break-words">
          {content}
        </p>
        
        {/* Timestamp - smaller text, slightly transparent */}
        <p className={`text-xs mt-1 ${isUser ? 'text-blue-100' : 'text-gray-500'}`}>
          {formatTime(timestamp)}
        </p>
      </div>
    </div>
  );
}

/**
 * ChatContainer Component
 * 
 * Purpose: Manages chat conversation state and displays message history
 * 
 * Features:
 * - Maintains array of messages in React state
 * - Auto-scrolls to bottom when new messages arrive
 * - Shows loading indicator when agent is typing
 * - Renders list of ChatMessage components
 * - Handles empty state (no messages yet)
 */
function ChatContainer({ messages, isLoading }) {
  // useRef: Create a reference to the bottom of the messages list
  // This persists across re-renders and gives us access to the DOM element
  const messagesEndRef = useRef(null);
  
  /**
   * scrollToBottom - Scrolls the chat to show the latest message
   * 
   * Uses scrollIntoView() browser API to smoothly scroll to the ref element
   */
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };
  
  /**
   * useEffect: Auto-scroll whenever messages change or loading state changes
   * 
   * Dependencies: [messages, isLoading]
   * - When messages array changes (new message added) → scroll
   * - When isLoading changes (agent starts/stops typing) → scroll
   * 
   * This ensures users always see the latest content
   */
  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);
  
  return (
    <div className="flex-1 overflow-y-auto p-6 bg-stone-50">
      {/* Empty State - Show when no messages yet */}
      {messages.length === 0 && !isLoading && (
        <div className="flex items-center justify-center h-full text-gray-400">
          <div className="text-center">
            <p className="text-lg font-medium">No messages yet</p>
            <p className="text-sm mt-1">Start a conversation to generate a coffee quote</p>
          </div>
        </div>
      )}
      
      {/* Messages List */}
      <div className="space-y-2">
        {messages.map(message => (
          <ChatMessage key={message.id} message={message} />
        ))}
        
        {/* Loading Indicator - "Agent is typing..." */}
        {isLoading && (
          <div className="flex justify-start mb-4">
            <div className="max-w-[75%] rounded-2xl px-4 py-3 bg-white border border-gray-200 shadow-sm">
              <div className="flex items-center space-x-2">
                <div className="flex space-x-1">
                  {/* Animated dots for typing indicator */}
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                </div>
                <span className="text-sm text-gray-500">Agent is thinking...</span>
              </div>
            </div>
          </div>
        )}
        
        {/* Invisible element at the bottom for auto-scroll target */}
        <div ref={messagesEndRef} />
      </div>
    </div>
  );
}

/**
 * ChatInput Component
 * 
 * Purpose: Text input for users to send messages to the chat
 * 
 * Props:
 * - onSendMessage: Function to call when user sends a message
 * - disabled: Boolean to disable input during agent processing
 * 
 * Features:
 * - Multi-line textarea support
 * - Enter to send, Shift+Enter for new line
 * - Send button with hover effects
 * - Auto-focus after sending
 * - Input validation (no empty messages)
 * - Disabled state styling
 */
function ChatInput({ onSendMessage, disabled }) {
  // State to track the current input value
  const [inputValue, setInputValue] = useState('');
  
  // Ref to access the textarea DOM element for focus management
  const inputRef = useRef(null);
  
  /**
   * handleSend - Processes and sends the message
   * 
   * Validation:
   * - Trims whitespace
   * - Only sends if message is not empty
   * - Clears input after sending
   * - Refocuses on input for next message
   */
  const handleSend = () => {
    const trimmedMessage = inputValue.trim();
    
    // Don't send empty messages
    if (!trimmedMessage) return;
    
    // Call parent's onSendMessage function with the message
    onSendMessage(trimmedMessage);
    
    // Clear the input
    setInputValue('');
    
    // Refocus on input for better UX
    inputRef.current?.focus();
  };
  
  /**
   * handleKeyDown - Handles keyboard shortcuts
   * 
   * @param {KeyboardEvent} e - The keyboard event
   * 
   * Logic:
   * - Enter alone: Send message
   * - Shift+Enter: Insert new line (default behavior, we don't prevent)
   * - Other keys: Normal behavior
   */
  const handleKeyDown = (e) => {
    // Check if Enter was pressed WITHOUT Shift
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault(); // Prevent default new line
      handleSend(); // Send the message instead
    }
    // If Shift+Enter, do nothing (let textarea add new line naturally)
  };
  
  return (
    <div className="p-4 bg-white border-t border-gray-200">
      <div className="flex gap-2">
        {/* Textarea for message input */}
        <textarea
          ref={inputRef}
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          placeholder={disabled ? "Agent is typing..." : "Type your message... (Enter to send, Shift+Enter for new line)"}
          rows={2}
          className={`
            flex-1 
            resize-none 
            rounded-xl 
            border 
            px-4 
            py-3 
            text-sm
            focus:outline-none 
            focus:ring-2 
            transition-all
            ${disabled 
              ? 'bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed' 
              : 'bg-white border-gray-300 focus:ring-amber-500 focus:border-amber-500'
            }
          `}
        />
        
        {/* Send Button */}
        <button
          onClick={handleSend}
          disabled={disabled || !inputValue.trim()}
          className={`
            px-6 
            rounded-xl 
            font-semibold 
            text-white 
            transition-all 
            duration-200
            flex 
            items-center 
            justify-center
            ${disabled || !inputValue.trim()
              ? 'bg-gray-300 cursor-not-allowed'
              : 'bg-amber-600 hover:bg-amber-700 hover:shadow-lg active:scale-95'
            }
          `}
        >
          <svg 
            xmlns="http://www.w3.org/2000/svg" 
            className="h-5 w-5" 
            viewBox="0 0 20 20" 
            fill="currentColor"
          >
            <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" />
          </svg>
        </button>
      </div>
    </div>
  );
}

function App() {
  /**
   * State Management for Chat Interface
   */
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  
  /**
   * LangGraph Integration State
   * 
   * client: LangGraph SDK client instance
   * threadId: Unique identifier for this conversation thread
   * streamController: Reference to current stream for resuming interrupts
   */
  const [client, setClient] = useState(null);
  const [threadId, setThreadId] = useState(null);
  const [streamController, setStreamController] = useState(null);
  
  /**
   * Track which state messages we've already displayed
   * to prevent duplicate messages when state is sent multiple times
   */
  const displayedMessagesRef = useRef(new Set());
  
  /**
   * addMessage - Helper function to add new messages to the chat
   * Uses counter to ensure unique IDs even for messages created at same millisecond
   */
  const messageCounterRef = useRef(0);
  
  const addMessage = (content, sender) => {
    messageCounterRef.current += 1;
    const newMessage = {
      id: `msg-${Date.now()}-${messageCounterRef.current}`,  // Unique ID with counter
      content,
      sender,
      timestamp: Date.now(),
    };
    
    setMessages(prev => [...prev, newMessage]);
  };

  /**
   * processStateMessages - Helper function to extract and display messages from LangGraph state
   * Prevents duplicate messages by tracking the actual message content
   *
   * @param {Object} state - LangGraph state object
   */
  const processStateMessages = (state) => {
    // Check for input instruction message (can change content between interrupts - initial vs edit)
    if (state.input_instruction_message) {
      const messageContent = state.input_instruction_message;
      if (!displayedMessagesRef.current.has(messageContent)) {
        addMessage(messageContent, 'agent');
        displayedMessagesRef.current.add(messageContent);
        setIsLoading(false);
      }
    }

    // Check for formatted quote message (quote display)
    if (state.formatted_quote_message) {
      const messageContent = state.formatted_quote_message;
      if (!displayedMessagesRef.current.has(messageContent)) {
        addMessage(messageContent, 'agent');
        displayedMessagesRef.current.add(messageContent);
      }
    }

    // Check for approval request message (second interrupt - review quote)
    if (state.approval_request_message) {
      const messageContent = state.approval_request_message;
      if (!displayedMessagesRef.current.has(messageContent)) {
        addMessage(messageContent, 'agent');
        displayedMessagesRef.current.add(messageContent);
        setIsLoading(false);
      }
    }

    // Check for final approval status
    if (state.status === 'approved' && !displayedMessagesRef.current.has('final_approval')) {
      addMessage('✅ Quote approved and finalized!', 'agent');
      displayedMessagesRef.current.add('final_approval');
      setIsLoading(false);
    }
  };
  
  /**
   * Initialize LangGraph Client and Thread
   * 
   * useEffect runs once on component mount (empty dependency array [])
   * 
   * Steps:
   * 1. Create LangGraph client connected to localhost:2024
   * 2. Create a new thread for this conversation
   * 3. Start the workflow to display welcome message
   * 
   * NOTE: Uses a ref to prevent double initialization in React StrictMode
   */
  const initRef = useRef(false);
  
  useEffect(() => {
    // Prevent double initialization in React StrictMode (development only)
    if (initRef.current) return;
    initRef.current = true;
    
    const initializeLangGraph = async () => {
      try {
        // Step 1: Create client instance
        const newClient = new Client({ apiUrl: 'http://localhost:2024' });
        setClient(newClient);
        
        // Step 2: Create a new thread (conversation session)
        const thread = await newClient.threads.create();
        setThreadId(thread.thread_id);
        
        // Step 3: Start the workflow to trigger welcome message
        await startWorkflow(newClient, thread.thread_id);
        
      } catch (error) {
        console.error('Failed to initialize LangGraph:', error);
        addMessage(
          'Error connecting to backend. Make sure LangGraph server is running on port 2024.',
          'agent'
        );
      }
    };
    
    initializeLangGraph();
  }, []); // Empty array = run once on mount
  
  /**
   * startWorkflow - Initiates the LangGraph workflow and handles streaming events
   * 
   * @param {Client} clientInstance - LangGraph client
   * @param {string} threadId - Thread identifier
   * 
   * This function:
   * - Starts a streaming run of the workflow
   * - Listens for events (state updates, interrupts)
   * - Extracts message content from state
   * - Displays messages in chat
   * - Handles interrupts by waiting for user input
   */
  const startWorkflow = async (clientInstance, threadId) => {
    try {
      setIsLoading(true);
      
      // Start streaming run of the "workflow" graph
      const stream = clientInstance.runs.stream(
        threadId,
        'workflow',  // Graph name from langgraph.json
        {
          input: {},  // Initial empty input
          streamMode: 'values'  // Get state values in events
        }
      );
      
      // Store stream reference for resuming interrupts
      setStreamController(stream);
      
      // Listen for events from the stream
      for await (const event of stream) {
        // Check for state values (contains our message fields)
        if (event.event === 'values' && event.data) {
          const state = event.data;

          // Display welcome message (only once)
          if (state.welcome_message && !displayedMessagesRef.current.has('welcome_message')) {
            addMessage(state.welcome_message, 'agent');
            displayedMessagesRef.current.add('welcome_message');
          }

          // Process other state messages using helper function
          processStateMessages(state);
        }

        // Check for workflow completion
        if (event.event === 'end') {
          setIsLoading(false);
        }
      }
      
    } catch (error) {
      console.error('Workflow error:', error);
      setIsLoading(false);
      addMessage('An error occurred during workflow execution.', 'agent');
    }
  };
  
  /**
   * handleUserMessage - Processes user input and resumes workflow
   *
   * When user sends a message at an interrupt point, this function:
   * 1. Adds user message to chat
   * 2. Resumes the LangGraph workflow with the user's input
   * 3. Processes any new state messages from the workflow
   *
   * Uses the Command pattern: { command: { resume: message } }
   */
  const handleUserMessage = async (message) => {
    // Add user message to chat
    addMessage(message, 'user');

    // Validate we have necessary connection info
    if (!client || !threadId) {
      console.error('Client not initialized');
      return;
    }

    try {
      setIsLoading(true);

      // Resume workflow using Command pattern
      const resumedStream = client.runs.stream(
        threadId,
        'workflow',
        {
          input: null,
          command: {
            resume: message  // Pass user's message to resume the interrupted workflow
          },
          streamMode: 'values'
        }
      );

      setStreamController(resumedStream);

      // Process events from the resumed stream
      for await (const event of resumedStream) {
        if (event.event === 'values' && event.data) {
          // Use helper function to process state messages
          processStateMessages(event.data);
        }

        if (event.event === 'end') {
          setIsLoading(false);
        }
      }

    } catch (error) {
      console.error('Error resuming workflow:', error);
      setIsLoading(false);
      addMessage('Error processing your message.', 'agent');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 to-stone-100 flex items-center justify-center p-4">
      <div className="max-w-3xl w-full bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col h-[700px]">
        {/* Header */}
        <div className="bg-gradient-to-r from-amber-600 to-orange-600 p-6">
          <h1 className="text-3xl font-bold text-white">
            ☕ Coffee Quote System
          </h1>
          <p className="text-amber-100 text-sm mt-1">
            Subtask 7.4 - LangGraph Integration {threadId ? '✅' : '⏳'}
          </p>
        </div>

        {/* ChatContainer - Now manages all message display */}
        <ChatContainer messages={messages} isLoading={isLoading} />

        {/* ChatInput - User message input */}
        <ChatInput 
          onSendMessage={handleUserMessage}
          disabled={isLoading || !threadId}
        />
      </div>
    </div>
  )
}

export default App
