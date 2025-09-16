# VisioNarrate 🎙️📖
> **AI-Powered Collaborative Storytelling Platform for Visually Impaired Users**

VisioNarrate is an inclusive storytelling platform that uses **AI (OpenAI GPT models)** to generate immersive, multi-sensory stories with rich audio narration.  
It is designed to make storytelling **accessible, interactive, and engaging** for visually impaired audiences.

---

## ✨ Features
- 🧠 **AI-Generated Stories** — vivid, sensory-rich storytelling powered by GPT models  
- 🎙️ **Audio Narration Support** — optimized for screen readers and TTS engines  
- 💬 **Interactive Story Assistant** — ask questions about stories, characters, or plot  
- 📦 **MongoDB Database** — save stories and chat history for each session  
- 🎨 **Modern UI** — built with React + Tailwind CSS + shadcn/ui  

---

## 🗂️ Project Structure

```
VISIONARRATE/
│
├── backend/ # FastAPI backend
│ ├── requirements.txt
│ └── server.py
│
├── frontend/ # React + Tailwind frontend
│ ├── public/
│ └── src/
│ ├── components/
│ ├── hooks/
│ ├── lib/
│ ├── App.js
│ └── index.js
│
├── tests/ # Test cases
│ └── backend_test.py
│
└── README.md
```

---

### ⚙️ Setup Instructions

# 1️⃣ Clone Repository
```bash
git clone https://github.com/<your-username>/VisioNarrate.git
cd VisioNarrate
```
# 2️⃣ Backend Setup (FastAPI)
```
cd backend
```
### Create virtual environment
```
python -m venv venv
source venv/bin/activate      # (Linux/Mac)
venv\Scripts\activate         # (Windows)
```
### Install dependencies
```
pip install -r requirements.txt
```
### **Create a .env file inside backend/:**
```
# OpenAI API Key
OPENAI_API_KEY=sk-xxxxxxxxxxxxxxxx

# MongoDB Connection (Atlas or local MongoDB Compass)
MONGO_URL=mongodb://localhost:27017
DB_NAME=visionarrate

# CORS allowed origins (frontend URL)
CORS_ORIGINS=http://localhost:3000
```
### Run the backend:
```
bash
 
uvicorn server:app --reload
By default, the API runs at:
👉 http://127.0.0.1:8000
```
# 3️⃣ Frontend Setup (React + Tailwind)
```
bash
 
cd ../frontend
npm install
npm start
```
Frontend runs at:
```
👉 http://localhost:3000
```
### 📡 API Endpoints
Root
```
bash
GET /api/
```
### Stories
-> POST /api/stories → Generate a new story

-> GET /api/stories → Fetch all stories

-> GET /api/stories/{story_id} → Fetch specific story

### Chat
-> POST /api/chat → Ask assistant a question

-> GET /api/chat/{session_id} → Get chat history

### Audio
POST /api/audio/synthesize → Generate TTS instructions

### **🧪 Testing**
Run backend tests:
```
bash
 
cd tests
pytest backend_test.py
```
### 🤝 Contributing
Fork this repo

-> Create a feature branch (git checkout -b feature-name)

-> Commit changes (git commit -m "Added feature")

-> Push branch (git push origin feature-name)

-> Open a Pull Request 🎉

### 📜 License
This project is licensed under the MIT License — feel free to use and modify.

### 💡 Future Improvements
🔊 Integrate real TTS (AWS Polly, Google TTS, Azure Speech)

🌍 Multi-language story generation

📱 Mobile app support

🎭 Voice-acted characters


### 👨‍💻 Author
Niranjan CN

🚀 Passionate about AI + Accessibility





