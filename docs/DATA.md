# Data

[Overview](../README.md) · [Docs index](README.md)

## Curriculum

| Path | Contents |
|---|---|
| `backend/input/pdfs/` | source textbooks |
| `backend/output/rag_chunks/` | one JSON file per book: `source`, `page`, `chunk_id`, `text` |
| `backend/input/story/` | activity definitions used for stories |
| `backend/chapter_modules.csv` | page range of each module; edit by hand to override detection |
| `backend/vectorstore/` | vector index built from the chunks |

## Learner records

```mermaid
erDiagram
    TEACHER ||--o{ STUDENT : teaches
    STUDENT ||--o{ LEARNING_GOAL : has
    STUDENT ||--o{ MASTERY_EVENT : records
    STUDENT ||--o{ CONVERSATION : holds
    CONVERSATION ||--o{ MESSAGE : contains
    STUDENT ||--o{ STUDENT_MEMORY : keeps
```

A student has a reading age, learning style, interests, neuro profile, and optional personal details (family names, place, favourites) used in stories. These are sensitive data about children: handle them under your consent and ethics terms.

Only one learning goal is active at a time.

A mastery event stores the concept, whether it was correct, any misconception, confidence, and the source book and page.

## Stories

Each activity in `backend/input/story/*.json` sits in a module and has a learning goal, teacher and child actions, a story blueprint (theme, goal, challenge, resolution), placeholders filled from the learner's profile, and `relevant_memory_categories`.

## Memories

Text or audio. Audio is transcribed and then discarded. Each memory is tagged with a title, summary, people, places, emotions, activities, keywords, an importance score and one category: `FAMILY`, `FRIENDS`, `SCHOOL`, `PERSONAL`, `PREFERENCE`, `EXPERIENCE` or `OTHER`. A story only uses memories in the categories its activity asks for.
