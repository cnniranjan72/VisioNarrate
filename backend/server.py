from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime, timezone
from emergentintegrations.llm.chat import LlmChat, UserMessage

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Define Models
class Story(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    prompt: str
    content: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    session_id: str
    accessibility_features: dict = Field(default_factory=dict)

class StoryCreate(BaseModel):
    title: str
    prompt: str
    session_id: Optional[str] = None

class ChatMessage(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    session_id: str
    story_id: Optional[str] = None
    message: str
    response: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    message_type: str = Field(default="story_question")  # story_question, clarification, etc.

class ChatRequest(BaseModel):
    session_id: str
    story_id: Optional[str] = None
    message: str
    message_type: str = Field(default="story_question")

class AudioRequest(BaseModel):
    text: str
    session_id: str

# LLM integration functions
def get_story_generation_chat(session_id: str):
    """Create LLM chat instance for story generation"""
    api_key = os.environ.get('EMERGENT_LLM_KEY')
    if not api_key:
        raise HTTPException(status_code=500, detail="LLM API key not configured")
    
    system_message = """You are an expert storyteller specialized in creating immersive, multi-sensory stories for visually impaired audiences with enhanced audio narration.

Your stories should:
1. Use rich, detailed descriptions of sounds, textures, smells, and tactile experiences
2. Create vivid scenes through auditory and sensory language
3. Include varied sentence structures for natural audio flow
4. Use dialogue and internal thoughts for voice variety
5. Include emotional cues and descriptive language that will sound natural when read aloud
6. Write in a way that flows beautifully when spoken - avoid complex punctuation
7. Use descriptive words that create natural voice modulation (whispers, excitement, drama)
8. Include interactive elements and moments of suspense or wonder

Write stories that sound engaging when narrated aloud, with natural rhythm and emotional depth. Focus on accessibility and inclusive storytelling that comes alive through voice narration."""
    
    chat = LlmChat(
        api_key=api_key,
        session_id=f"story_{session_id}",
        system_message=system_message
    )
    return chat.with_model("openai", "gpt-4o")

def get_assistant_chat(session_id: str):
    """Create LLM chat instance for interactive assistant"""
    api_key = os.environ.get('EMERGENT_LLM_KEY')
    if not api_key:
        raise HTTPException(status_code=500, detail="LLM API key not configured")
    
    system_message = """You are a helpful interactive storytelling assistant for visually impaired users. Your role is to:

1. Answer questions about stories and their content
2. Provide clarifications about characters, plot, or settings
3. Explain sensory descriptions in more detail when asked
4. Help users understand story elements
5. Suggest interactive story directions or choices
6. Provide additional context or background information

Always be patient, clear, and descriptive. Focus on making stories more accessible and engaging through your explanations."""
    
    chat = LlmChat(
        api_key=api_key,
        session_id=f"assistant_{session_id}",
        system_message=system_message
    )
    return chat.with_model("openai", "gpt-4o")

# API Endpoints
@api_router.get("/")
async def root():
    return {"message": "AI-Powered Collaborative Storytelling Platform API"}

@api_router.post("/stories", response_model=Story)
async def create_story(story_request: StoryCreate):
    try:
        # Generate session ID if not provided
        session_id = story_request.session_id or str(uuid.uuid4())
        
        # Get story generation chat
        chat = get_story_generation_chat(session_id)
        
        # Create story generation prompt
        story_prompt = f"""Create an immersive, multi-sensory story based on this prompt: "{story_request.prompt}"

The story should be titled "{story_request.title}" and should:
- Be engaging and accessible for visually impaired audiences
- Include rich sensory descriptions (sounds, textures, smells, feelings)
- Be approximately 300-500 words long
- Have clear narrative structure with beginning, middle, and end
- Include interactive elements or moments where listeners might want to ask questions

Focus on creating a vivid, immersive experience through detailed non-visual sensory language."""

        user_message = UserMessage(text=story_prompt)
        story_content = await chat.send_message(user_message)
        
        # Create story object
        story = Story(
            title=story_request.title,
            prompt=story_request.prompt,
            content=story_content,
            session_id=session_id,
            accessibility_features={
                "has_audio_description": True,
                "sensory_rich": True,
                "screen_reader_optimized": True
            }
        )
        
        # Save to database
        story_dict = story.dict()
        story_dict['created_at'] = story_dict['created_at'].isoformat()
        await db.stories.insert_one(story_dict)
        
        return story
    except Exception as e:
        logging.error(f"Error creating story: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to create story: {str(e)}")

@api_router.get("/stories", response_model=List[Story])
async def get_stories(session_id: Optional[str] = None):
    try:
        query = {}
        if session_id:
            query["session_id"] = session_id
        
        stories = await db.stories.find(query).sort("created_at", -1).to_list(50)
        
        # Parse datetime strings back to datetime objects
        for story in stories:
            if isinstance(story.get('created_at'), str):
                story['created_at'] = datetime.fromisoformat(story['created_at'])
        
        return [Story(**story) for story in stories]
    except Exception as e:
        logging.error(f"Error fetching stories: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to fetch stories")

@api_router.get("/stories/{story_id}", response_model=Story)
async def get_story(story_id: str):
    try:
        story = await db.stories.find_one({"id": story_id})
        if not story:
            raise HTTPException(status_code=404, detail="Story not found")
        
        # Parse datetime string back to datetime object
        if isinstance(story.get('created_at'), str):
            story['created_at'] = datetime.fromisoformat(story['created_at'])
        
        return Story(**story)
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"Error fetching story: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to fetch story")

@api_router.post("/chat", response_model=ChatMessage)
async def chat_with_assistant(chat_request: ChatRequest):
    try:
        # Get assistant chat
        chat = get_assistant_chat(chat_request.session_id)
        
        # If story_id is provided, get story context
        context = ""
        if chat_request.story_id:
            story = await db.stories.find_one({"id": chat_request.story_id})
            if story:
                context = f"\n\nStory Context:\nTitle: {story['title']}\nContent: {story['content']}\n\n"
        
        # Create message with context
        message_with_context = f"{context}User question: {chat_request.message}"
        user_message = UserMessage(text=message_with_context)
        
        # Get response from assistant
        response = await chat.send_message(user_message)
        
        # Create chat message object
        chat_message = ChatMessage(
            session_id=chat_request.session_id,
            story_id=chat_request.story_id,
            message=chat_request.message,
            response=response,
            message_type=chat_request.message_type
        )
        
        # Save to database
        chat_dict = chat_message.dict()
        chat_dict['created_at'] = chat_dict['created_at'].isoformat()
        await db.chat_messages.insert_one(chat_dict)
        
        return chat_message
    except Exception as e:
        logging.error(f"Error in chat: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to process chat: {str(e)}")

@api_router.get("/chat/{session_id}", response_model=List[ChatMessage])
async def get_chat_history(session_id: str, story_id: Optional[str] = None):
    try:
        query = {"session_id": session_id}
        if story_id:
            query["story_id"] = story_id
        
        messages = await db.chat_messages.find(query).sort("created_at", 1).to_list(100)
        
        # Parse datetime strings back to datetime objects
        for message in messages:
            if isinstance(message.get('created_at'), str):
                message['created_at'] = datetime.fromisoformat(message['created_at'])
        
        return [ChatMessage(**message) for message in messages]
    except Exception as e:
        logging.error(f"Error fetching chat history: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to fetch chat history")

@api_router.post("/audio/synthesize")
async def synthesize_audio(audio_request: AudioRequest):
    """
    Text-to-speech endpoint - returns audio synthesis instructions
    In a full implementation, this would integrate with a TTS service
    """
    try:
        # For now, return instructions for client-side TTS
        # In production, you might integrate with services like:
        # - AWS Polly, Google Cloud TTS, or Azure Cognitive Services
        return {
            "text": audio_request.text,
            "session_id": audio_request.session_id,
            "audio_instructions": {
                "use_web_speech_api": True,
                "voice_settings": {
                    "rate": 0.9,
                    "pitch": 1.0,
                    "volume": 1.0
                },
                "accessibility_optimized": True
            }
        }
    except Exception as e:
        logging.error(f"Error in audio synthesis: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to process audio request")

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()