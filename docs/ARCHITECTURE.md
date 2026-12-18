# Architecture

[Overview](../README.md) · [Docs index](README.md)

## Containers

```mermaid
flowchart LR
    browser["Browser"] --> nginx["nginx<br/>serves the React app<br/>proxies /api"]
    nginx --> api["FastAPI<br/>backend/api_main.py"]
    api --> service["TutorService"]
    service --> tutor["LangGraph runtime"]
    tutor --> retriever["RAGRetriever"]
    retriever --> chroma[("Chroma<br/>backend/vectorstore")]
    retriever -.fallback.-> json[("chunk JSON<br/>backend/output/rag_chunks")]
    tutor --> groq["Groq"]
    api --> gemini["Gemini<br/>stories, speech, memories"]
    api --> sqlite[("SQLite<br/>backend/data")]
```

Model names are set in `backend/langgraph_app/config.py` and `.env`. Record the ones in use when reporting experiments.

## Tutor graph

Built in `backend/langgraph_app/graph/builder.py`.

```mermaid
stateDiagram-v2
    [*] --> parent_orchestrator
    parent_orchestrator --> intent_classifier
    intent_classifier --> goal_drift_checker

    goal_drift_checker --> new_concept_retriever: new concept
    goal_drift_checker --> answer_retriever: answering a check
    goal_drift_checker --> smalltalk_responder: small talk
    goal_drift_checker --> drift_redirect: off the goal

    new_concept_retriever --> new_concept_personalizer
    new_concept_personalizer --> personalization_gate
    personalization_gate --> new_concept_personalizer: too complex, once
    personalization_gate --> evaluator: deliver

    answer_retriever --> answer_evaluator
    answer_evaluator --> remediation: not correct
    answer_evaluator --> [*]: correct

    evaluator --> [*]
    remediation --> [*]
    smalltalk_responder --> [*]
    drift_redirect --> [*]
```

A failed or missing evaluation is never scored as correct.

## One question, end to end

```mermaid
sequenceDiagram
    actor L as Learner
    participant A as API
    participant G as Tutor graph
    participant R as Retriever
    participant M as Language model
    participant D as Database

    L->>A: question
    A->>D: profile and active goal
    A->>G: state
    G->>M: intent and goal check
    G->>R: query
    R-->>G: passages with book and page
    G->>M: explain for this learner
    G->>M: write a check question
    G-->>A: explanation, check, sources
    A->>D: save the turn
    A-->>L: response
    L->>A: answer
    A->>G: evaluate against passages
    G->>D: mastery event
```

## Retrieval

`backend/langgraph_app/services/retriever.py`, tuned in `config.py`.

```mermaid
flowchart LR
    q["question"] --> e["embed<br/>multilingual model"]
    e --> c["candidates<br/>cosine search"]
    c --> f["similarity floor"]
    f --> d["one per source page"]
    d --> r["lexical rerank"]
    r --> k["top passages"]
```

The floor is soft: if nothing clears it, the candidates are kept.

## Curriculum pipeline

Offline, and only needed to add or rebuild material.

```mermaid
flowchart LR
    pdf["input/pdfs"] --> img["page images<br/>pdf2image"] --> ocr["Tesseract, Malayalam"]
    ocr --> clean["clean and chunk"] --> json["output/rag_chunks"]
    json --> index["build_vector_index.py"] --> chroma[("vectorstore")]
```

## Adaptive loop

```mermaid
flowchart LR
    check["check question"] --> answer["answer"] --> judge["evaluate"]
    judge --> event[("mastery event")]
    event --> rule{"enough recent attempts<br/>and cooldown passed?"}
    rule -->|mostly correct| up["reading age up one"]
    rule -->|mostly wrong| down["reading age down one"]
    rule -->|otherwise| same["unchanged"]
    up --> next["next explanation"]
    down --> next
    same --> next
```

The rule is in `services/sqlalchemy_student_db.py`: success of 80% or more raises the reading age, 35% or less lowers it, over the last 10 events, with at least 8 attempts and a cooldown of 10 events. Reading age stays between 8 and 16. Topics the learner does well in are added to their interests.

## Stories and memories

```mermaid
flowchart LR
    note["memory: text or audio"] --> extract["transcribe and tag"] --> mem[("memories")]
    activity["curriculum activity"] --> story["story generation"]
    profile[("learner profile")] --> story
    mem -->|matching categories| story
    story --> speech["read aloud"]
```

## Code map

| Path | Role |
|---|---|
| `backend/api_main.py` | HTTP API and authentication |
| `backend/app/` | database models, auth, user services |
| `backend/langgraph_app/graph/` | graph, nodes, mastery side effects |
| `backend/langgraph_app/services/` | model calls, retrieval, intent, chapter mode |
| `backend/pipeline/` | OCR, cleaning, indexing |
| `frontend/src/pages/` | home, sign-in and the role dashboards |
