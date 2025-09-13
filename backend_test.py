#!/usr/bin/env python3
"""
Comprehensive Backend Testing for AI-Powered Collaborative Storytelling Platform
Tests all backend APIs including LLM integration, story generation, chat assistant, and database operations.
"""

import requests
import json
import uuid
import time
from datetime import datetime
import sys
import os

# Get backend URL from frontend .env file
def get_backend_url():
    try:
        with open('/app/frontend/.env', 'r') as f:
            for line in f:
                if line.startswith('REACT_APP_BACKEND_URL='):
                    return line.split('=', 1)[1].strip()
    except Exception as e:
        print(f"Error reading frontend .env: {e}")
        return None

BASE_URL = get_backend_url()
if not BASE_URL:
    print("ERROR: Could not get backend URL from frontend/.env")
    sys.exit(1)

API_BASE = f"{BASE_URL}/api"
print(f"Testing backend at: {API_BASE}")

# Test session ID
TEST_SESSION_ID = str(uuid.uuid4())
print(f"Using test session ID: {TEST_SESSION_ID}")

# Test results tracking
test_results = {
    "llm_integration": {"passed": False, "error": None},
    "story_generation": {"passed": False, "error": None, "story_id": None},
    "story_retrieval": {"passed": False, "error": None},
    "chat_assistant": {"passed": False, "error": None},
    "chat_history": {"passed": False, "error": None},
    "audio_synthesis": {"passed": False, "error": None}
}

def print_test_header(test_name):
    print(f"\n{'='*60}")
    print(f"TESTING: {test_name}")
    print(f"{'='*60}")

def print_test_result(test_name, passed, error=None):
    status = "✅ PASSED" if passed else "❌ FAILED"
    print(f"\n{test_name}: {status}")
    if error:
        print(f"Error: {error}")

def test_api_root():
    """Test the root API endpoint"""
    print_test_header("API Root Endpoint")
    try:
        response = requests.get(f"{API_BASE}/", timeout=10)
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.json()}")
        
        if response.status_code == 200:
            print("✅ API Root endpoint is accessible")
            return True
        else:
            print(f"❌ API Root endpoint failed with status {response.status_code}")
            return False
    except Exception as e:
        print(f"❌ API Root endpoint error: {str(e)}")
        return False

def test_story_generation():
    """Test story generation API with LLM integration"""
    print_test_header("Story Generation API (LLM Integration Test)")
    
    # Test data for storytelling platform
    story_data = {
        "title": "The Enchanted Forest Adventure",
        "prompt": "A young explorer discovers a magical forest where every tree whispers ancient secrets and the ground beneath their feet hums with mysterious energy. They must navigate through this sensory-rich world using only their hearing, touch, and intuition.",
        "session_id": TEST_SESSION_ID
    }
    
    try:
        print(f"Sending story creation request...")
        print(f"Title: {story_data['title']}")
        print(f"Prompt: {story_data['prompt']}")
        
        response = requests.post(
            f"{API_BASE}/stories",
            json=story_data,
            headers={"Content-Type": "application/json"},
            timeout=60  # LLM calls can take time
        )
        
        print(f"Status Code: {response.status_code}")
        
        if response.status_code == 200:
            story = response.json()
            print(f"✅ Story created successfully!")
            print(f"Story ID: {story['id']}")
            print(f"Session ID: {story['session_id']}")
            print(f"Content length: {len(story['content'])} characters")
            print(f"Accessibility features: {story['accessibility_features']}")
            
            # Verify story content has sensory descriptions
            content = story['content'].lower()
            sensory_keywords = ['sound', 'hear', 'touch', 'feel', 'texture', 'smell', 'whisper', 'echo', 'rustle']
            found_keywords = [word for word in sensory_keywords if word in content]
            
            if found_keywords:
                print(f"✅ Story contains sensory descriptions: {found_keywords}")
            else:
                print("⚠️ Story may lack rich sensory descriptions")
            
            # Store story ID for later tests
            test_results["story_generation"]["story_id"] = story['id']
            test_results["story_generation"]["passed"] = True
            test_results["llm_integration"]["passed"] = True  # LLM worked if story was generated
            
            return True, story['id']
        else:
            error_msg = f"Status {response.status_code}: {response.text}"
            print(f"❌ Story generation failed: {error_msg}")
            test_results["story_generation"]["error"] = error_msg
            test_results["llm_integration"]["error"] = error_msg
            return False, None
            
    except Exception as e:
        error_msg = str(e)
        print(f"❌ Story generation error: {error_msg}")
        test_results["story_generation"]["error"] = error_msg
        test_results["llm_integration"]["error"] = error_msg
        return False, None

def test_story_retrieval(story_id=None):
    """Test story retrieval endpoints"""
    print_test_header("Story Retrieval APIs")
    
    try:
        # Test getting all stories
        print("Testing GET /api/stories...")
        response = requests.get(f"{API_BASE}/stories", timeout=10)
        print(f"Status Code: {response.status_code}")
        
        if response.status_code == 200:
            stories = response.json()
            print(f"✅ Retrieved {len(stories)} stories")
            
            # Test getting stories by session
            print(f"\nTesting GET /api/stories with session_id...")
            response = requests.get(f"{API_BASE}/stories?session_id={TEST_SESSION_ID}", timeout=10)
            
            if response.status_code == 200:
                session_stories = response.json()
                print(f"✅ Retrieved {len(session_stories)} stories for session")
                
                # Test getting specific story if we have an ID
                if story_id:
                    print(f"\nTesting GET /api/stories/{story_id}...")
                    response = requests.get(f"{API_BASE}/stories/{story_id}", timeout=10)
                    
                    if response.status_code == 200:
                        story = response.json()
                        print(f"✅ Retrieved specific story: {story['title']}")
                        test_results["story_retrieval"]["passed"] = True
                        return True
                    else:
                        error_msg = f"Failed to get specific story: {response.status_code}"
                        print(f"❌ {error_msg}")
                        test_results["story_retrieval"]["error"] = error_msg
                        return False
                else:
                    test_results["story_retrieval"]["passed"] = True
                    return True
            else:
                error_msg = f"Failed to get session stories: {response.status_code}"
                print(f"❌ {error_msg}")
                test_results["story_retrieval"]["error"] = error_msg
                return False
        else:
            error_msg = f"Failed to get stories: {response.status_code}"
            print(f"❌ {error_msg}")
            test_results["story_retrieval"]["error"] = error_msg
            return False
            
    except Exception as e:
        error_msg = str(e)
        print(f"❌ Story retrieval error: {error_msg}")
        test_results["story_retrieval"]["error"] = error_msg
        return False

def test_chat_assistant(story_id=None):
    """Test interactive chat assistant API"""
    print_test_header("Interactive Chat Assistant API")
    
    # Test questions about storytelling
    test_questions = [
        {
            "message": "What makes a story accessible for visually impaired listeners?",
            "message_type": "story_question"
        }
    ]
    
    # Add story-specific question if we have a story
    if story_id:
        test_questions.append({
            "message": "Can you describe the main character's journey in this story?",
            "message_type": "story_question"
        })
    
    try:
        for i, question in enumerate(test_questions):
            print(f"\nTesting chat question {i+1}: {question['message']}")
            
            chat_data = {
                "session_id": TEST_SESSION_ID,
                "message": question["message"],
                "message_type": question["message_type"]
            }
            
            if story_id and i == 1:  # Second question is story-specific
                chat_data["story_id"] = story_id
            
            response = requests.post(
                f"{API_BASE}/chat",
                json=chat_data,
                headers={"Content-Type": "application/json"},
                timeout=60  # LLM calls can take time
            )
            
            print(f"Status Code: {response.status_code}")
            
            if response.status_code == 200:
                chat_response = response.json()
                print(f"✅ Chat response received!")
                print(f"Response length: {len(chat_response['response'])} characters")
                print(f"Message ID: {chat_response['id']}")
                
                # Check if response is relevant
                response_text = chat_response['response'].lower()
                if any(word in response_text for word in ['story', 'accessible', 'visually', 'impaired', 'sensory']):
                    print("✅ Response appears relevant to accessibility and storytelling")
                else:
                    print("⚠️ Response may not be fully relevant")
                
                if i == len(test_questions) - 1:  # Last question
                    test_results["chat_assistant"]["passed"] = True
            else:
                error_msg = f"Chat failed with status {response.status_code}: {response.text}"
                print(f"❌ {error_msg}")
                test_results["chat_assistant"]["error"] = error_msg
                return False
        
        return True
        
    except Exception as e:
        error_msg = str(e)
        print(f"❌ Chat assistant error: {error_msg}")
        test_results["chat_assistant"]["error"] = error_msg
        return False

def test_chat_history():
    """Test chat history retrieval"""
    print_test_header("Chat History Retrieval")
    
    try:
        print(f"Testing GET /api/chat/{TEST_SESSION_ID}...")
        response = requests.get(f"{API_BASE}/chat/{TEST_SESSION_ID}", timeout=10)
        print(f"Status Code: {response.status_code}")
        
        if response.status_code == 200:
            chat_history = response.json()
            print(f"✅ Retrieved {len(chat_history)} chat messages")
            
            if chat_history:
                latest_message = chat_history[-1]
                print(f"Latest message: {latest_message['message'][:50]}...")
                print(f"Response preview: {latest_message['response'][:100]}...")
            
            test_results["chat_history"]["passed"] = True
            return True
        else:
            error_msg = f"Failed to get chat history: {response.status_code}"
            print(f"❌ {error_msg}")
            test_results["chat_history"]["error"] = error_msg
            return False
            
    except Exception as e:
        error_msg = str(e)
        print(f"❌ Chat history error: {error_msg}")
        test_results["chat_history"]["error"] = error_msg
        return False

def test_audio_synthesis():
    """Test audio synthesis API"""
    print_test_header("Audio Synthesis API")
    
    audio_data = {
        "text": "Welcome to our AI-powered storytelling platform. This text will be converted to speech for accessibility.",
        "session_id": TEST_SESSION_ID
    }
    
    try:
        print(f"Testing audio synthesis...")
        print(f"Text to synthesize: {audio_data['text']}")
        
        response = requests.post(
            f"{API_BASE}/audio/synthesize",
            json=audio_data,
            headers={"Content-Type": "application/json"},
            timeout=10
        )
        
        print(f"Status Code: {response.status_code}")
        
        if response.status_code == 200:
            audio_response = response.json()
            print(f"✅ Audio synthesis response received!")
            print(f"Audio instructions: {audio_response['audio_instructions']}")
            
            # Verify response structure
            if 'audio_instructions' in audio_response and 'voice_settings' in audio_response['audio_instructions']:
                print("✅ Audio response has proper structure")
                test_results["audio_synthesis"]["passed"] = True
                return True
            else:
                error_msg = "Audio response missing required fields"
                print(f"❌ {error_msg}")
                test_results["audio_synthesis"]["error"] = error_msg
                return False
        else:
            error_msg = f"Audio synthesis failed with status {response.status_code}: {response.text}"
            print(f"❌ {error_msg}")
            test_results["audio_synthesis"]["error"] = error_msg
            return False
            
    except Exception as e:
        error_msg = str(e)
        print(f"❌ Audio synthesis error: {error_msg}")
        test_results["audio_synthesis"]["error"] = error_msg
        return False

def print_final_results():
    """Print comprehensive test results"""
    print(f"\n{'='*80}")
    print("FINAL TEST RESULTS")
    print(f"{'='*80}")
    
    total_tests = len(test_results)
    passed_tests = sum(1 for result in test_results.values() if result["passed"])
    
    print(f"Overall: {passed_tests}/{total_tests} tests passed")
    print(f"Session ID used: {TEST_SESSION_ID}")
    
    for test_name, result in test_results.items():
        status = "✅ PASSED" if result["passed"] else "❌ FAILED"
        print(f"\n{test_name.replace('_', ' ').title()}: {status}")
        if result["error"]:
            print(f"  Error: {result['error']}")
    
    # Critical issues summary
    critical_failures = []
    if not test_results["llm_integration"]["passed"]:
        critical_failures.append("LLM Integration (GPT-4o) not working")
    if not test_results["story_generation"]["passed"]:
        critical_failures.append("Story Generation API failed")
    if not test_results["chat_assistant"]["passed"]:
        critical_failures.append("Interactive Chat Assistant failed")
    
    if critical_failures:
        print(f"\n🚨 CRITICAL ISSUES:")
        for issue in critical_failures:
            print(f"  - {issue}")
    else:
        print(f"\n🎉 All critical backend functionality is working!")
    
    return passed_tests == total_tests

def main():
    """Run all backend tests"""
    print("Starting comprehensive backend testing for AI-Powered Collaborative Storytelling Platform")
    print(f"Backend URL: {API_BASE}")
    print(f"Test started at: {datetime.now()}")
    
    # Test API accessibility first
    if not test_api_root():
        print("❌ Cannot access API - stopping tests")
        return False
    
    # Test story generation (includes LLM integration test)
    story_success, story_id = test_story_generation()
    
    # Test story retrieval
    test_story_retrieval(story_id)
    
    # Test chat assistant
    test_chat_assistant(story_id)
    
    # Test chat history
    test_chat_history()
    
    # Test audio synthesis
    test_audio_synthesis()
    
    # Print final results
    all_passed = print_final_results()
    
    print(f"\nTest completed at: {datetime.now()}")
    return all_passed

if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1)