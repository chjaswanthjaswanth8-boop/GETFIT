# GETFIT – AI Personal Fitness & Nutrition Platform

<p align="center">
  <img src="client/public/default-bg.jpg" alt="GETFIT Hero" width="800" style="border-radius: 20px; box-shadow: 0 10px 30px rgba(0,0,0,0.5);" />
</p>

<p align="center">
  <strong>Track Your Body. Fuel Your Goals. Become Stronger.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-18.3-61DAFB?logo=react&logoColor=black" />
  <img src="https://img.shields.io/badge/TypeScript-5.5-3178C6?logo=typescript&logoColor=white" />
  <img src="https://img.shields.io/badge/Vite-5.4-646CFF?logo=vite&logoColor=white" />
  <img src="https://img.shields.io/badge/Node.js-20+-339933?logo=nodedotjs&logoColor=white" />
  <img src="https://img.shields.io/badge/Express-4.19-000000?logo=express&logoColor=white" />
  <img src="https://img.shields.io/badge/SQLite-3-003B57?logo=sqlite&logoColor=white" />
  <img src="https://img.shields.io/badge/Python-3.10+-3776AB?logo=python&logoColor=white" />
  <img src="https://img.shields.io/badge/PWA-Ready-5A0FC8?logo=pwa&logoColor=white" />
  <img src="https://img.shields.io/badge/Capacitor-Mobile%20Ready-119EFF?logo=capacitor&logoColor=white" />
</p>

---

## 🌟 Overview

**GETFIT** is a mobile-first AI fitness and nutrition monitoring web application and Progressive Web App (PWA). It features deep learning vision models for multi-ingredient food calorie estimation and biomechanical human pose analysis, built with a modern dark theme and neon green accents.

---

## 🚀 Key Features

### 1. 🥗 AI Food Calorie & Nutrition Analyzer
- **Dual Input Modes:**
  - **Live Food Camera:** Live video feed with plate framing ring, camera switching (front/rear), and instant frame freeze.
  - **Device Upload:** Mobile gallery and desktop file picker (JPG, PNG, WEBP) with an in-browser image crop/rotate tool.
- **Micro-Nutrient Decomposition:** Estimates serving size, portion weight in **grams**, Calories, Protein, Carbs, Fat, and Dietary Fiber.
- **Interactive Editing:** Edit dish names, adjust grams, add/remove ingredients, select meal category (*Breakfast, Lunch, Dinner, Snacks*), and save directly to daily totals.
- **Photo History:** Chronological log of meals with high-resolution lightbox previews and date filtering.

### 2. 🏋️ AI Fitness & Biomechanical Posture Monitoring
- **Dual Input Modes:** Live fitness camera with silhouette alignment overlays or photo upload.
- **Body Progress Tracking:** Analyzes visible posture, muscle definition, and bilateral symmetry. Features date-based side-by-side photo comparison.
- **Biomechanical Joint Angle Evaluation:** Measures joint angles (knee flexion, hip hinge, elbow flare, torso inclination) across compound movements (*Squats, Deadlifts, Bench Press, Pushups, Planks, Lunges*), flagging mechanical faults and delivering coaching cues.
- **Exercise Identification:** Detects movements and maps targeted primary and secondary muscle groups.

### 3. 📊 Daily Fitness Dashboard
- Interactive circular progress rings for steps, water, calories, and macros.
- Daily fitness completion percentage and adherence scoring.
- Real-time workout split schedule and supplement reminders.

### 4. 👟 Step Counter & Smart Water Tracker
- Step monitoring with distance (km) and calorie burn calculation.
- Dynamic water cup visualizer with quick add buttons (+250ml, +500ml, +1000ml).

### 5. 🤖 GETFIT Coach AI Assistant
- Conversational fitness assistant connected directly to the user's live database metrics (today's calories, protein consumed, water intake, steps, and split status).

### 6. 📱 PWA & Mobile Architecture
- Installable as a Progressive Web App (PWA) with service worker offline caching.
- Capacitor-ready architecture for Android & iOS packaging.

---

## 🏗️ Repository Architecture

```
GETFIT/
├── client/                     # React 18 + TypeScript + Vite + Tailwind CSS
│   ├── public/                 # PWA manifest, service worker, default backgrounds
│   └── src/
│       ├── components/         # LiveCameraModal, ImageAdjustmentModal, StatRing, Navbar
│       ├── context/            # AuthContext (state, tokens, background persistence)
│       ├── pages/              # 12 responsive pages (Dashboard, Food, Body, Workout, etc.)
│       └── services/           # Typed REST API client
│
├── server/                     # Node.js + Express + TypeScript + SQLite
│   ├── data/                   # SQLite database (getfit.db)
│   ├── uploads/                # User photo uploads (secured)
│   └── src/
│       ├── middleware/         # JWT authentication middleware
│       ├── routes/             # REST route modules (meals, steps, body, ai, etc.)
│       ├── aiService.ts        # Gemini Vision & Python AI integration engine
│       └── db.ts               # Database migrations and query helpers
│
└── ai-training/                # Standalone AI Subsystem
    ├── api/                    # Microservice (FastAPI/HTTP) on port 8000
    ├── checkpoints/            # Best model checkpoints (food, nutrition, exercise, pose)
    ├── dashboard/              # Internal Admin Training Metrics Dashboard on port 8501
    ├── datasets/               # Dataset ingestion & curation pipelines
    ├── evaluation/             # Model evaluation summaries, confusion matrices, audit reports
    ├── models/                 # Versioned production models (v2.0) with SHA256 manifests
    ├── notebooks/              # Google Colab GPU notebooks for 100k image scale
    └── scripts/                # Dataset ingestion, training, evaluation, and export scripts
```

---

## ⚡ Quick Start Guide

### Prerequisites
- [Node.js](https://nodejs.org/) (v18 or higher)
- [Python](https://www.python.org/) (v3.10 or higher)

### 1. Start the Python AI Microservice
```bash
cd ai-training
python api/main.py
# Running on http://localhost:8000
```

### 2. Start the Backend API Server
```bash
cd server
npm install
npm run build
node dist/index.js
# Running on http://localhost:5000
```

### 3. Start the Web Client
```bash
cd client
npm install
npm run dev
# Running on http://localhost:5173
```

---

## 🔐 Environment Configuration

Create a `.env` file in `server/`:
```env
PORT=5000
JWT_SECRET=your_jwt_secret_key_here
PYTHON_AI_URL=http://localhost:8000
GEMINI_API_KEY=optional_gemini_api_key_for_cloud_vision
```

---

## 🛡️ Privacy & Medical Disclaimer

GETFIT provides educational and instructional fitness insights based on computer vision models and user inputs. It is not a clinical medical device. For medical diagnosis, clinical body composition, or treatment, consult a certified healthcare professional.

---

## 📄 License

Licensed under the MIT License.
