# Rozgar Sathi - ML Service (Team Sentinel)

This is the Machine Learning and AI backend microservice for the **Rozgar Sathi** platform. It is built using **FastAPI** to handle compute-intensive AI operations, while the core Node.js backend handles business logic and databases.

## 🚀 Key Features

1. **AI Resume Generator** (`/generate-resume`): Generates professional, bilingual (Hindi + English) resumes for unorganized sector workers using Groq LLM APIs. Includes an intelligent caching mechanism to save API costs.
2. **Employer Trust Score** (`/trust-score`): Calculates a reliable trust tier out of 100 for employers based on their verification status, rating, hiring volume, and account age.
3. **Employee/Job-seeker Score** (`/employee-score`): Ranks job-seekers to help employers find reliable workers based on completed jobs, profile completeness, and average rating.
4. **Smart Job Matching** (`/job-match`): Connects local workers with relevant jobs using geographical boundaries (Haversine formula for distance) and skill matching overlap.
5. **SOS Emergency Trigger** (`/sos/trigger`): Uses Twilio to instantly broadcast SMS and Voice Call alerts to emergency contacts with exact GPS coordinates for safety.

## 📁 File Structure

- `main.py`: The entry point for the FastAPI server, exposing REST API endpoints.
- `resume_generator.py`: Groq LLM integration and local caching logic.
- `trust_score.py`: Algorithm for computing employer trust and tiering.
- `employee_score.py`: Algorithm for computing the job-seeker rating.
- `matching.py`: Geographical constraints and skill-matching engine logic.
- `sos.py`: Twilio emergency call and SMS broadcast integration.
- `data.py`: Centralized sample/dummy datasets meant for demos without a DB.
- `requirements.txt`: Python pip dependencies.
- `Dockerfile`: Configuration to containerize the ML service (e.g., for Render or AWS deployment).

## 💻 Getting Started (Local Development)

### 1. Requirements
Ensure you have Python 3.9+ installed and optionally set up a virtual environment.

### 2. Installations
Install the required packages using pip:

```bash
pip install -r requirements.txt
```

### 3. Environment Variables
Ensure you have a `.env` file containing your API keys (DO NOT commit this file to GitHub):

```env
GROQ_API_KEY=your_groq_key_here
TWILIO_ACCOUNT_SID=your_twilio_sid
TWILIO_AUTH_TOKEN=your_twilio_auth_token
TWILIO_PHONE_NUMBER=your_twilio_phone
```

### 4. Running the Server
Start the FastAPI server locally:

```bash
uvicorn main:app --reload
```

The endpoints will be available at `http://localhost:8000`. You can easily test all APIs directly by going to `http://localhost:8000/docs` (Interactive Swagger UI).
