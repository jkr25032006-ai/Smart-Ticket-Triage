# Customer Support Ticket Triage

A Flask web app that classifies support tickets, assigns urgency and team, drafts a first reply, stores results in SQLite, and visualizes ticket volume.

## Features
- Single-ticket triage and CSV batch upload
- Strict JSON output validated with Pydantic
- One retry/repair attempt for malformed AI output
- Optional OpenAI integration; deterministic demo mode works without an API key
- SQLite persistence, category/priority/team filters, Chart.js dashboard
- 20-row labelled evaluation set and field-level accuracy report

## 1. Requirements
- Python 3.10+
- Optional OpenAI API key for live LLM classification

## 2. Run locally
```bash
git clone <your-repository-url>
cd customer-support-ticket-triage
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux:
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
```
Add your API key to `.env` if you want live AI:
```env
OPENAI_API_KEY=your_key_here
OPENAI_MODEL=gpt-4o-mini
```
If the key is blank, the app runs in Demo mode with a rule-based classifier. This is useful for testing the interface, but it is not an LLM accuracy result.

Start:
```bash
python app.py
```
Open http://127.0.0.1:5000

## 3. Try the app
- Click **Load sample**, then **Triage ticket**.
- Upload `data/sample_tickets.csv` for batch processing.
- Use the dashboard filters.
- Click **Run 20-ticket evaluation**.

## 4. API endpoints
| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Health and AI mode |
| POST | `/api/triage` | Triage one JSON ticket `{ "text": "..." }` |
| POST | `/api/triage/batch` | Upload CSV as form field `file` |
| GET | `/api/tickets` | List/filter saved tickets |
| GET | `/api/stats` | Dashboard counts |
| POST | `/api/evaluate` | Evaluate `data/labelled_test.csv` |

## 5. GitHub
Create an empty GitHub repository, then:
```bash
git init
git add .
git commit -m "Build customer support ticket triage app"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/customer-support-ticket-triage.git
git push -u origin main
```
Never commit `.env` or expose your API key. `.gitignore` excludes it.

## 6. Deploy on Render
1. Push the project to GitHub.
2. In Render, create **New + > Web Service**, connect the repository.
3. Build command: `pip install -r requirements.txt`
4. Start command: `gunicorn app:app`
5. Add environment variables `OPENAI_API_KEY` and `OPENAI_MODEL`.
6. For persistent SQLite storage, attach a persistent disk and set `DATABASE_PATH` to a path on that disk. For a production multi-user system, use managed PostgreSQL instead.

Add `gunicorn` to `requirements.txt` before deploying:
```bash
echo gunicorn >> requirements.txt
```

## 7. Evaluation notes
The included 20-row CSV is a starter reference set. Inspect and correct every label with a human reviewer before using it as ground truth for a formal accuracy claim. The evaluation endpoint compares four fields (category, priority, sentiment, team) and reports field-level and aggregate accuracy. Draft replies are not included in the accuracy score. Demo mode uses deterministic rules, so its score is only a software smoke test—not evidence of LLM performance.

## Project structure
```text
customer-support-ticket-triage/
├── app.py
├── requirements.txt
├── .env.example
├── .gitignore
├── README.md
├── data/
│   ├── sample_tickets.csv
│   └── labelled_test.csv
├── templates/
│   └── index.html
└── static/
    ├── style.css
    └── app.js
```
