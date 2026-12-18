<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/logo.png">
  <img alt="NeuroLearn" src="docs/logo-light.png">
</picture>

# A tutor that adapts to each child.

Funded research on adaptive tutoring for neurodivergent learners.

## The research

NeuroLearn asks: **what can AI do for neurodivergent people?** Can it adapt to the way each of them learns? Where does it help, and where does it fall short?

We explore these questions with children with ADHD, dyslexia, autism and dyscalculia, in their own language, Malayalam.

We visited **Kerala's BUDS special schools** to learn from the children, and sought the insight of **expert teachers** and of **people who already build technology** for neurodivergent people.

Research and development is complete, and **clinical trials with learners begin in January 2027**.

## How it works

```mermaid
flowchart LR
    subgraph ingest["Curriculum"]
        corpus[("curriculum corpus")] --> ocr["OCR ingestion"] --> chunks[("chunk embeddings")]
    end

    utterance(["learner utterance"]) --> intent{"intent classification"}
    intent -->|small talk| bypass["small-talk bypass"]
    intent --> drift{"goal-drift detection"}
    drift -->|off goal| redirect["goal redirection"]
    drift --> retrieve["hybrid retrieval"]
    chunks -.-> retrieve
    retrieve --> generate["profile-conditioned generation"]
    generate --> gate{"complexity gate"}
    gate -->|one bounded revision| generate
    gate --> probe(["comprehension probe"])
```

```mermaid
flowchart LR
    response(["learner response"]) --> evaluate{"response evaluation"}
    evaluate -->|correct| model[("learner model")]
    evaluate -->|not yet| model
    model -->|not yet| remediate["remediation"]
    model -->|reading age| next["next explanation"]
```

## System

```mermaid
flowchart TB
    web["Web app: student, teacher, parent, admin"] --> api["Tutor API"]
    api --> tutor["Tutor graph"]
    tutor --> retriever["Retriever"]
    retriever --> index[("Vector index")]
    tutor --> llm["Language model service"]
    api --> speech["Story, speech and memory service"]
    api --> store[("Learners, goals, mastery, conversations")]
```

## Run it

```bash
cp .env.example .env      # add GROQ_API_KEY and gemini_api_key
docker compose up --build
```

The web app is at `http://localhost:3000`. Demo accounts and local setup are in [docs/RUNNING.md](docs/RUNNING.md).

## Documentation

| Document | What is in it |
|---|---|
| [Architecture](docs/ARCHITECTURE.md) | Tutor graph, retrieval, adaptive loop, data model |
| [Running](docs/RUNNING.md) | Setup, demo accounts, data pipeline, tests, troubleshooting |
| [API](docs/API.md) | Endpoints, roles, request examples |
| [Data](docs/DATA.md) | Curriculum, chunks, stories, memories, learner records |
| [Deployment](docs/DEPLOYMENT.md) | Containers, persistence, what to harden first |

## License

Proprietary. Copying, redistribution, modification and commercial use need written permission. See [LICENSE](LICENSE).
