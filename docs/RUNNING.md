# Running NeuroLearn

[Overview](../README.md) · [Docs index](README.md)

## With Docker

```bash
cp .env.example .env      # then fill in the keys
docker compose up --build
```

| Service | URL |
|---|---|
| Web app | http://localhost:3000 |
| API | http://localhost:8000 |
| API docs | http://localhost:8000/api/docs |

The first build is slow: it installs CPU-only PyTorch and puts the embedding model in the image.

Hot reload, with the web app on port 5173:

```bash
docker compose -f compose.yaml -f compose.dev.yaml up --build
```

### Keys

| Variable | Used for |
|---|---|
| `GROQ_API_KEY` | tutor answers and checks. Without it, tutor endpoints return 503 |
| `gemini_api_key` | stories, speech and memory transcription |
| `JWT_SECRET_KEY` | signing sign-in tokens |

`.env` is read from the repository root or `backend/.env`. If both exist, `backend/.env` wins.

## Demo accounts

`admin` / `admin` is created on first run. The others come from the seed script:

```bash
docker compose exec backend python -m database.seed_evadb
```

| Role | Username | Password |
|---|---|---|
| Student (Eva) | `student1` | `student123` |
| Teacher | `teacher1` | `teacher123` |
| Admin | `admin` | `admin` |

Do not write to the database from the host while the containers run; SQLite in WAL mode does not share memory across a bind mount.

## Without Docker

Python 3.10+, Node 18+.

```bash
cd backend
pip install torch --index-url https://download.pytorch.org/whl/cpu
pip install -r requirements.txt
python -m uvicorn api_main:app --port 8000 --reload
```

```bash
cd frontend
npm install
npm run dev          # http://localhost:5173, proxies /api to port 8000
```

## Command-line tutor

Run from `backend/`.

```bash
python manage_student_db.py add --student-id s100 --name "Test User" \
  --learning-style analogy-heavy --reading-age 12 --interests chess football \
  --neuro-profile adhd dyslexia
python manage_student_db.py set-goal --student-id s100 --goal "Learn handwashing basics"
python main.py --student-id s100
python manage_student_db.py mastery --student-id s100 --limit 20
```

## Curriculum pipeline

Only needed to rebuild from PDFs. Requires Tesseract with `mal.traineddata`, and Poppler.

```bash
python pipeline/pdf_content_pipeline.py
python pipeline/build_vector_index.py
```

## Tests

```bash
curl -sS http://localhost:8000/api/health
python test_api.py
pytest tests/
```

## Troubleshooting

| Symptom | Fix |
|---|---|
| Tutor returns 503 | set `GROQ_API_KEY` |
| Speech returns 502 | rate limit on the speech service; wait a minute |
| Page refresh gives 404 | the web server must serve `index.html` for unknown paths |
| `unable to open database file` | run the backend from `backend/`, or create `backend/data/` |
| Poppler or Tesseract not found | install them and add to `PATH` |
| Chroma errors on Windows | the tutor falls back to chunk JSON; reinstall `chromadb` and rebuild the index |
| Weak answers | try `--retrieval-candidate-k` and `--retrieval-min-similarity` on `main.py` |

## Contributing

Keep changes inside the existing service boundaries, keep source tracing intact, and update these documents when commands or paths change.
