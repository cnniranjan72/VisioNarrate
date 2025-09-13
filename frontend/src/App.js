import React, { useState, useEffect, useRef } from "react";
import "./App.css";
import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Utility function for generating session IDs
const generateSessionId = () => {
  return 'session_' + Math.random().toString(36).substring(2) + Date.now().toString(36);
};

// Voice Recognition Hook
const useVoiceRecognition = () => {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [recognition, setRecognition] = useState(null);

  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      const recognitionInstance = new SpeechRecognition();
      
      recognitionInstance.continuous = false;
      recognitionInstance.interimResults = true;
      recognitionInstance.lang = 'en-US';
      
      setRecognition(recognitionInstance);
    }
  }, []);

  const startListening = (callback) => {
    if (recognition) {
      setTranscript('');
      setIsListening(true);
      
      recognition.onresult = (event) => {
        const current = event.resultIndex;
        const transcript = event.results[current][0].transcript;
        setTranscript(transcript);
        
        if (event.results[current].isFinal) {
          callback(transcript);
          setIsListening(false);
        }
      };
      
      recognition.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
        speakText("Sorry, I couldn't understand. Please try again.");
      };
      
      recognition.onend = () => {
        setIsListening(false);
      };
      
      recognition.start();
      speakText("I'm listening...");
    } else {
      speakText("Voice recognition is not supported in your browser.");
    }
  };

  const stopListening = () => {
    if (recognition && isListening) {
      recognition.stop();
      setIsListening(false);
    }
  };

  return { isListening, transcript, startListening, stopListening };
};

// Voice Commands Hook
const useVoiceCommands = (handlers) => {
  const { startListening } = useVoiceRecognition();

  const processVoiceCommand = (transcript) => {
    const command = transcript.toLowerCase().trim();
    
    // Navigation commands
    if (command.includes('create story') || command.includes('new story')) {
      handlers.createStory && handlers.createStory();
    } else if (command.includes('play story') || command.includes('read story')) {
      handlers.playStory && handlers.playStory();
    } else if (command.includes('stop audio') || command.includes('stop reading')) {
      handlers.stopAudio && handlers.stopAudio();
    } else if (command.includes('open chat') || command.includes('ask question')) {
      handlers.openChat && handlers.openChat();
    } else if (command.includes('close chat')) {
      handlers.closeChat && handlers.closeChat();
    } else if (command.includes('help') || command.includes('commands')) {
      handlers.showHelp && handlers.showHelp();
    } else {
      speakText("I didn't recognize that command. Say 'help' to hear available commands.");
    }
  };

  const startVoiceCommand = () => {
    startListening(processVoiceCommand);
  };

  return { startVoiceCommand };
};

// Enhanced audio synthesis function with content-aware modulations
const speakText = (text, options = {}) => {
  if ('speechSynthesis' in window) {
    // Clean text by removing/replacing punctuations for smoother speech
    const cleanText = preprocessTextForSpeech(text);
    
    // Split text into segments for varied narration
    const segments = analyzeTextSegments(text);
    
    if (segments.length <= 1) {
      // Simple single utterance
      const utterance = createModulatedUtterance(cleanText, segments[0] || {});
      window.speechSynthesis.speak(utterance);
      return utterance;
    } else {
      // Multi-segment narration with modulations
      return speakSegmentedText(segments);
    }
  } else {
    console.warn('Speech synthesis not supported');
    return null;
  }
};

// Preprocess text to remove or replace punctuations for natural speech
const preprocessTextForSpeech = (text) => {
  return text
    // Replace multiple punctuation marks with pauses
    .replace(/[.!?]+/g, ' pause ')
    .replace(/[,:;]/g, ' short-pause ')
    .replace(/--/g, ' long-pause ')
    .replace(/\n\n/g, ' paragraph-break ')
    .replace(/\n/g, ' line-break ')
    // Remove remaining punctuation
    .replace(/["""''()[\]{}]/g, '')
    .replace(/[*#]/g, '')
    // Clean up extra spaces
    .replace(/\s+/g, ' ')
    .trim();
};

// Analyze text content to determine appropriate voice modulations
const analyzeTextSegments = (text) => {
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
  
  return sentences.map(sentence => {
    const cleanSentence = sentence.trim();
    let modulation = {
      rate: 0.9,
      pitch: 1.0,
      volume: 1.0,
      emphasis: 'normal'
    };
    
    // Detect question - higher pitch
    if (cleanSentence.includes('?') || cleanSentence.toLowerCase().includes('what') || 
        cleanSentence.toLowerCase().includes('how') || cleanSentence.toLowerCase().includes('why')) {
      modulation.pitch = 1.2;
      modulation.rate = 0.8;
    }
    
    // Detect excitement/exclamation - higher energy
    if (cleanSentence.includes('!') || 
        /(amazing|incredible|wonderful|exciting|brilliant)/i.test(cleanSentence)) {
      modulation.pitch = 1.1;
      modulation.rate = 1.0;
      modulation.volume = 1.0;
      modulation.emphasis = 'excited';
    }
    
    // Detect whisper/quiet content - lower volume and pitch
    if (/(whisper|quiet|soft|gentle|murmur)/i.test(cleanSentence)) {
      modulation.pitch = 0.8;
      modulation.rate = 0.7;
      modulation.volume = 0.7;
      modulation.emphasis = 'whisper';
    }
    
    // Detect dramatic content - slower, more dramatic
    if (/(dramatic|mysterious|ancient|magic|deep|dark|shadow)/i.test(cleanSentence)) {
      modulation.pitch = 0.9;
      modulation.rate = 0.7;
      modulation.volume = 0.9;
      modulation.emphasis = 'dramatic';
    }
    
    // Detect action/movement - faster pace
    if (/(run|rush|quick|fast|suddenly|burst|dash)/i.test(cleanSentence)) {
      modulation.rate = 1.1;
      modulation.pitch = 1.05;
      modulation.emphasis = 'action';
    }
    
    // Detect dialogue - different modulation
    if (cleanSentence.includes('"') || cleanSentence.includes('"') || cleanSentence.includes('"')) {
      modulation.pitch = 1.05;
      modulation.rate = 0.95;
      modulation.emphasis = 'dialogue';
    }
    
    return {
      text: preprocessTextForSpeech(cleanSentence),
      modulation: modulation,
      originalText: cleanSentence
    };
  });
};

// Create utterance with specific modulations
const createModulatedUtterance = (text, segment = {}) => {
  const utterance = new SpeechSynthesisUtterance(text);
  const mod = segment.modulation || {};
  
  utterance.rate = mod.rate || 0.9;
  utterance.pitch = mod.pitch || 1.0;
  utterance.volume = mod.volume || 1.0;
  
  // Add subtle delays based on content
  if (mod.emphasis === 'dramatic') {
    utterance.rate = Math.max(0.6, utterance.rate - 0.1);
  } else if (mod.emphasis === 'whisper') {
    utterance.rate = Math.max(0.5, utterance.rate - 0.2);
  }
  
  return utterance;
};

// Speak segmented text with modulations and pauses
const speakSegmentedText = (segments) => {
  let currentIndex = 0;
  const utterances = [];
  
  const speakNextSegment = () => {
    if (currentIndex >= segments.length) return;
    
    const segment = segments[currentIndex];
    const utterance = createModulatedUtterance(segment.text, segment);
    
    utterance.onend = () => {
      // Add pause between segments based on content
      const pauseDuration = getPauseDuration(segment);
      
      setTimeout(() => {
        currentIndex++;
        speakNextSegment();
      }, pauseDuration);
    };
    
    utterance.onerror = () => {
      console.warn('Speech error, continuing to next segment');
      currentIndex++;
      speakNextSegment();
    };
    
    utterances.push(utterance);
    window.speechSynthesis.speak(utterance);
  };
  
  speakNextSegment();
  return utterances[0]; // Return first utterance for reference
};

// Determine pause duration between segments
const getPauseDuration = (segment) => {
  const mod = segment.modulation || {};
  
  if (mod.emphasis === 'dramatic') return 800;
  if (mod.emphasis === 'whisper') return 600;
  if (segment.originalText.includes('?')) return 500;
  if (segment.originalText.includes('!')) return 400;
  
  return 300; // Default pause
};

// Story Creation Component with Voice Input
const StoryCreator = ({ onStoryCreated, sessionId, isLoading, setIsLoading }) => {
  const [title, setTitle] = useState("");
  const [prompt, setPrompt] = useState("");
  const [voiceInputMode, setVoiceInputMode] = useState(null); // 'title' or 'prompt'
  const titleRef = useRef(null);
  const promptRef = useRef(null);
  const { isListening, startListening, stopListening } = useVoiceRecognition();

  const handleVoiceInput = (field) => {
    if (isListening) {
      stopListening();
      return;
    }

    setVoiceInputMode(field);
    const fieldName = field === 'title' ? 'story title' : 'story prompt';
    speakText(`Please speak your ${fieldName}`);
    
    startListening((transcript) => {
      if (field === 'title') {
        setTitle(transcript);
        speakText(`Title set to: ${transcript}`);
      } else {
        setPrompt(transcript);
        speakText(`Prompt recorded. ${transcript.substring(0, 50)}...`);
      }
      setVoiceInputMode(null);
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !prompt.trim()) {
      speakText("Please provide both a title and prompt for your story.");
      return;
    }

    setIsLoading(true);
    speakText("Creating your story. This may take a moment...");
    
    try {
      const response = await axios.post(`${API}/stories`, {
        title: title.trim(),
        prompt: prompt.trim(),
        session_id: sessionId
      });
      
      onStoryCreated(response.data);
      setTitle("");
      setPrompt("");
      
      // Announce success
      speakText(`Story "${response.data.title}" has been created successfully. You can now play it or ask questions about it.`);
      
      const ariaLive = document.getElementById('aria-live-region');
      if (ariaLive) {
        ariaLive.textContent = `Story "${response.data.title}" created successfully.`;
      }
    } catch (error) {
      console.error("Error creating story:", error);
      const errorMsg = "Error creating story. Please try again.";
      speakText(errorMsg);
      const ariaLive = document.getElementById('aria-live-region');
      if (ariaLive) {
        ariaLive.textContent = errorMsg;
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleVoiceCreateStory = () => {
    if (title.trim() && prompt.trim()) {
      handleSubmit({ preventDefault: () => {} });
    } else {
      speakText("Please provide both title and prompt before creating the story. Use voice input buttons or type them.");
    }
  };

  // Expose function for voice commands
  useEffect(() => {
    window.voiceCreateStory = handleVoiceCreateStory;
  }, [title, prompt]);

  return (
    <section className="story-creator" aria-label="Create New Story">
      <h2 className="section-title">Create Your Story</h2>
      <div className="voice-instructions">
        <p>💡 Use voice commands: Say "Create story" or use the microphone buttons below</p>
      </div>
      
      <form onSubmit={handleSubmit} className="story-form">
        <div className="form-group">
          <label htmlFor="story-title" className="form-label">
            Story Title
          </label>
          <div className="voice-input-container">
            <input
              id="story-title"
              ref={titleRef}
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="form-input"
              placeholder="Enter your story title or use voice input..."
              disabled={isLoading}
              aria-describedby="title-help"
              required
            />
            <button
              type="button"
              onClick={() => handleVoiceInput('title')}
              className={`btn-voice-input ${voiceInputMode === 'title' && isListening ? 'listening' : ''}`}
              disabled={isLoading}
              aria-label="Use voice input for story title"
            >
              {voiceInputMode === 'title' && isListening ? '🎤 Listening...' : '🎤 Voice'}
            </button>
          </div>
          <div id="title-help" className="form-help">
            Give your story a descriptive title using keyboard or voice input
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="story-prompt" className="form-label">
            Story Prompt
          </label>
          <div className="voice-input-container">
            <textarea
              id="story-prompt"
              ref={promptRef}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="form-textarea"
              placeholder="Describe what kind of story you'd like to create or use voice input..."
              disabled={isLoading}
              aria-describedby="prompt-help"
              rows="4"
              required
            />
            <button
              type="button"
              onClick={() => handleVoiceInput('prompt')}
              className={`btn-voice-input ${voiceInputMode === 'prompt' && isListening ? 'listening' : ''}`}
              disabled={isLoading}
              aria-label="Use voice input for story prompt"
            >
              {voiceInputMode === 'prompt' && isListening ? '🎤 Listening...' : '🎤 Voice'}
            </button>
          </div>
          <div id="prompt-help" className="form-help">
            Provide details about characters, setting, or theme using keyboard or voice input
          </div>
        </div>

        <button
          type="submit"
          className="btn-primary"
          disabled={isLoading || !title.trim() || !prompt.trim()}
          aria-describedby="create-button-help"
        >
          {isLoading ? "Creating Story..." : "Create Story"}
        </button>
        <div id="create-button-help" className="form-help">
          {isLoading ? "Please wait while your story is being generated" : "Click to generate your personalized story or say 'create story'"}
        </div>
      </form>
    </section>
  );
};

// Story Display Component
const StoryDisplay = ({ story, onPlayAudio, isPlaying, sessionId }) => {
  const [showChat, setShowChat] = useState(false);
  const [audioMode, setAudioMode] = useState('enhanced'); // 'enhanced' or 'simple'
  const storyRef = useRef(null);

  const handlePlayStory = () => {
    if (story?.content) {
      onPlayAudio(story.content);
    }
  };

  const handleToggleChat = () => {
    setShowChat(!showChat);
    // Announce to screen readers
    const announcement = showChat ? "Chat assistant closed" : "Chat assistant opened";
    const ariaLive = document.getElementById('aria-live-region');
    if (ariaLive) {
      ariaLive.textContent = announcement;
    }
  };

  const handleToggleAudioMode = () => {
    const newMode = audioMode === 'enhanced' ? 'simple' : 'enhanced';
    setAudioMode(newMode);
    const announcement = `Audio mode changed to ${newMode}`;
    const ariaLive = document.getElementById('aria-live-region');
    if (ariaLive) {
      ariaLive.textContent = announcement;
    }
  };

  if (!story) return null;

  return (
    <article className="story-display" aria-label={`Story: ${story.title}`}>
      <header className="story-header">
        <h2 className="story-title">{story.title}</h2>
        <div className="story-meta">
          <time dateTime={story.created_at} className="story-date">
            Created: {new Date(story.created_at).toLocaleDateString()}
          </time>
        </div>
      </header>

      <div className="story-controls">
        <button
          onClick={handlePlayStory}
          className="btn-audio"
          disabled={isPlaying}
          aria-label={isPlaying ? "Audio is playing" : "Play story with enhanced narration"}
        >
          {isPlaying ? "🔊 Playing..." : "🎵 Play Story"}
        </button>
        
        <button
          onClick={handleToggleAudioMode}
          className="btn-audio-mode"
          aria-label={`Switch to ${audioMode === 'enhanced' ? 'simple' : 'enhanced'} audio mode`}
        >
          🎭 {audioMode === 'enhanced' ? 'Enhanced' : 'Simple'} Mode
        </button>
        
        <button
          onClick={handleToggleChat}
          className="btn-chat"
          aria-label={showChat ? "Close chat assistant" : "Open chat assistant"}
          aria-expanded={showChat}
        >
          💬 {showChat ? "Close Chat" : "Ask Questions"}
        </button>
      </div>

      <div className="audio-features-info">
        <p className="audio-description">
          {audioMode === 'enhanced' ? 
            "🎭 Enhanced mode: Natural voice modulation, punctuation cleanup, and emotion-based pacing" :
            "🔤 Simple mode: Standard text-to-speech narration"
          }
        </p>
      </div>

      <div className="story-content-container">
        <div 
          ref={storyRef}
          className="story-content"
          role="article"
          aria-label="Story content"
          tabIndex="0"
        >
          {story.content}
        </div>
        
        {showChat && (
          <ChatAssistant 
            storyId={story.id} 
            sessionId={sessionId}
            storyContent={story.content}
            audioMode={audioMode}
          />
        )}
      </div>
    </article>
  );
};

// Chat Assistant Component with Voice Input
const ChatAssistant = ({ storyId, sessionId, storyContent, audioMode = 'enhanced' }) => {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isVoiceInput, setIsVoiceInput] = useState(false);
  const chatEndRef = useRef(null);
  const messageInputRef = useRef(null);
  const { isListening, startListening, stopListening } = useVoiceRecognition();

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleVoiceInput = () => {
    if (isListening) {
      stopListening();
      return;
    }

    setIsVoiceInput(true);
    speakText("Please ask your question about the story");
    
    startListening((transcript) => {
      setNewMessage(transcript);
      speakText(`Question recorded: ${transcript.substring(0, 50)}...`);
      setIsVoiceInput(false);
    });
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || isLoading) return;

    const userMessage = newMessage.trim();
    setNewMessage("");
    setIsLoading(true);
    
    speakText("Let me think about that question...");

    try {
      const response = await axios.post(`${API}/chat`, {
        session_id: sessionId,
        story_id: storyId,
        message: userMessage,
        message_type: "story_question"
      });

      setMessages(prev => [...prev, {
        id: response.data.id,
        message: userMessage,
        response: response.data.response,
        created_at: response.data.created_at,
        isUser: false
      }]);

      // Automatically read the response aloud
      setTimeout(() => {
        speakText(response.data.response);
      }, 500);

      // Announce new response to screen readers
      const ariaLive = document.getElementById('aria-live-region');
      if (ariaLive) {
        ariaLive.textContent = `Assistant responded: ${response.data.response.substring(0, 100)}...`;
      }

    } catch (error) {
      console.error("Error sending message:", error);
      const errorMsg = "Error sending message. Please try again.";
      speakText(errorMsg);
      const ariaLive = document.getElementById('aria-live-region');
      if (ariaLive) {
        ariaLive.textContent = errorMsg;
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handlePlayResponse = (text) => {
    speakText(text);
  };

  return (
    <aside className="chat-assistant" aria-label="Story Assistant Chat">
      <header className="chat-header">
        <h3>Story Assistant</h3>
        <p className="chat-description">
          Ask questions about the story, characters, or get clarifications
          <span className="audio-mode-indicator">
            {audioMode === 'enhanced' ? ' • Enhanced audio responses' : ' • Simple audio responses'}
          </span>
        </p>
        <div className="voice-chat-instructions">
          <p>🎤 Use voice: Click microphone button or say "ask question"</p>
        </div>
      </header>

      <div className="chat-messages" role="log" aria-live="polite" aria-label="Chat conversation">
        {messages.length === 0 && (
          <div className="chat-welcome">
            <p>Hi! I'm here to help you understand and explore the story. Feel free to ask me anything about the characters, plot, settings, or request more details about any part of the story.</p>
            <p className="audio-tip">💡 Tip: Use voice input to ask questions naturally, and I'll read my responses aloud automatically!</p>
          </div>
        )}
        
        {messages.map((msg, index) => (
          <div key={msg.id || index} className="chat-message-pair">
            <div className="user-message" role="comment">
              <div className="message-content">
                <strong>You:</strong> {msg.message}
              </div>
            </div>
            <div className="assistant-message" role="comment">
              <div className="message-content">
                <strong>Assistant:</strong> {msg.response}
              </div>
              <button
                onClick={() => handlePlayResponse(msg.response)}
                className="btn-play-response"
                aria-label="Replay assistant response with enhanced narration"
                title="Replay with voice modulation and natural pacing"
              >
                🎭
              </button>
            </div>
          </div>
        ))}
        
        {isLoading && (
          <div className="loading-message" aria-live="polite">
            <div className="message-content">
              <em>Assistant is thinking...</em>
            </div>
          </div>
        )}
        
        <div ref={chatEndRef} />
      </div>

      <form onSubmit={handleSendMessage} className="chat-input-form">
        <div className="chat-input-container">
          <label htmlFor="chat-message" className="sr-only">
            Type your question about the story
          </label>
          <div className="voice-input-container">
            <input
              id="chat-message"
              ref={messageInputRef}
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="Ask about the story or use voice input..."
              className="chat-input"
              disabled={isLoading}
              aria-describedby="chat-help"
            />
            <button
              type="button"
              onClick={handleVoiceInput}
              className={`btn-voice-input ${isVoiceInput && isListening ? 'listening' : ''}`}
              disabled={isLoading}
              aria-label="Use voice input for question"
            >
              {isVoiceInput && isListening ? '🎤 Listening...' : '🎤'}
            </button>
          </div>
          <div id="chat-help" className="sr-only">
            Ask questions about characters, plot, settings, or request clarifications
          </div>
        </div>
        <button
          type="submit"
          className="btn-send"
          disabled={!newMessage.trim() || isLoading}
          aria-label="Send message to assistant"
        >
          {isLoading ? "..." : "Send"}
        </button>
      </form>
    </aside>
  );
};

// Main App Component
function App() {
  const [stories, setStories] = useState([]);
  const [currentStory, setCurrentStory] = useState(null);
  const [sessionId] = useState(() => generateSessionId());
  const [isLoading, setIsLoading] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const currentUtteranceRef = useRef(null);

  useEffect(() => {
    // Load existing stories for this session
    loadStories();
  }, [sessionId]);

  const loadStories = async () => {
    try {
      const response = await axios.get(`${API}/stories?session_id=${sessionId}`);
      setStories(response.data);
      if (response.data.length > 0 && !currentStory) {
        setCurrentStory(response.data[0]);
      }
    } catch (error) {
      console.error("Error loading stories:", error);
    }
  };

  const handleStoryCreated = (newStory) => {
    setStories(prev => [newStory, ...prev]);
    setCurrentStory(newStory);
    
    // Auto-scroll to story after creation
    setTimeout(() => {
      const storyElement = document.querySelector('.story-display');
      if (storyElement) {
        storyElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 100);
  };

  const handlePlayAudio = (text) => {
    // Stop any current audio
    if (currentUtteranceRef.current) {
      window.speechSynthesis.cancel();
    }
    
    setIsPlaying(true);
    const utterance = speakText(text, {
      rate: 0.9,
      pitch: 1.0,
      volume: 1.0
    });
    
    if (utterance) {
      currentUtteranceRef.current = utterance;
      utterance.onend = () => {
        setIsPlaying(false);
        currentUtteranceRef.current = null;
      };
      utterance.onerror = () => {
        setIsPlaying(false);
        currentUtteranceRef.current = null;
      };
    } else {
      setIsPlaying(false);
    }
  };

  const handleStopAudio = () => {
    window.speechSynthesis.cancel();
    setIsPlaying(false);
    currentUtteranceRef.current = null;
  };

  return (
    <div className="app">
      {/* Skip to main content link for screen readers */}
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* ARIA live region for announcements */}
      <div 
        id="aria-live-region" 
        aria-live="polite" 
        aria-atomic="true" 
        className="sr-only"
      ></div>

      <header className="app-header" role="banner">
        <h1 className="app-title">
          AI-Powered Collaborative Storytelling Platform
        </h1>
        <p className="app-subtitle">
          Create and explore immersive stories through AI assistance and interactive narration
        </p>
        
        {isPlaying && (
          <div className="audio-controls">
            <button 
              onClick={handleStopAudio}
              className="btn-stop-audio"
              aria-label="Stop audio playback"
            >
              ⏹️ Stop Audio
            </button>
          </div>
        )}
      </header>

      <main id="main-content" className="main-content" role="main">
        <div className="content-container">
          <StoryCreator
            onStoryCreated={handleStoryCreated}
            sessionId={sessionId}
            isLoading={isLoading}
            setIsLoading={setIsLoading}
          />

          {currentStory && (
            <StoryDisplay
              story={currentStory}
              onPlayAudio={handlePlayAudio}
              isPlaying={isPlaying}
              sessionId={sessionId}
            />
          )}

          {stories.length > 1 && (
            <section className="story-history" aria-label="Previous Stories">
              <h2 className="section-title">Your Stories</h2>
              <nav className="story-list" role="navigation" aria-label="Story navigation">
                {stories.map((story) => (
                  <button
                    key={story.id}
                    onClick={() => setCurrentStory(story)}
                    className={`story-item ${currentStory?.id === story.id ? 'active' : ''}`}
                    aria-pressed={currentStory?.id === story.id}
                  >
                    <div className="story-item-title">{story.title}</div>
                    <div className="story-item-date">
                      {new Date(story.created_at).toLocaleDateString()}
                    </div>
                  </button>
                ))}
              </nav>
            </section>
          )}
        </div>
      </main>

      <footer className="app-footer" role="contentinfo">
        <p>
          Accessible storytelling platform designed for inclusive experiences.
          <br />
          Session ID: {sessionId}
        </p>
      </footer>
    </div>
  );
}

export default App;