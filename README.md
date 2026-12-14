# Real-Time Multilingual Speech-to-Text Web Application

A full-stack web application that transcribes spoken Hindi, English, and Hinglish (Hindi + English) in real time, provides Text-to-Speech (TTS) audio playback, and persists transcription history in a MySQL relational database with full CRUD operations.

## Features
- **Real-Time Multilingual Transcription:** Live speech-to-text streaming supporting Hindi (`hi-IN`), Hinglish, and English (`en-IN`, `en-US`).
- **Self-Hosted Open-Source Speech Model:** Includes a FastAPI endpoint powered by `faster-whisper` for offline/audio-file transcription.
- **Text-to-Speech (TTS) Playback:** Built-in browser speech synthesis to read back transcribed or edited text.
- **Full CRUD Dashboard:** Create, view, edit, and delete saved transcriptions stored in MySQL.

## Tech Stack
- **Backend:** Python, FastAPI, Uvicorn, SQLAlchemy, PyMySQL, Faster-Whisper
- **Frontend:** HTML5, CSS3, JavaScript (Web Speech API)
- **Database:** MySQL

## Project Structure
   ## Real-time Transcription/
### ├── app.py                  # FastAPI application, CRUD APIs, and Whisper endpoint
### ├── database.py             # SQLAlchemy MySQL engine and session configuration
### ├── models.py               # Database schema definition
### ├── requirements.txt        # Python dependencies
### ├── .env                    # Environment variables template
### ├── static/
### │   ├── style.css           # Dashboard styling
### │   └── app.js              # Real-time speech recognition and CRUD fetch logic
### └── templates/
### │   └── index.html          # Main web interface
