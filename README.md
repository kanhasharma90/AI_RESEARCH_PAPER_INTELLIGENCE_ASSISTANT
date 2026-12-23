# AI Research Paper Intelligence Assistant

A full-stack research assistant that uses semantic search and retrieval-augmented generation (RAG) to answer questions from academic papers with page-level citations.

## Overview

Reading hundreds of research papers to answer a specific question is time-consuming. This project indexes research PDFs as page-aware text passages, retrieves passages by semantic similarity, and uses those passages as context for answer generation. Source identifiers, page numbers and verification results help users inspect the evidence behind an answer.

The application is designed as a local research tool, with separate ingestion, retrieval, generation and presentation layers.

The application provides a dashboard, research library, semantic search, AI research chat and connection settings. It also supports incremental indexing of text-based PDFs through a Python ingestion script.

## Problem Statement

Traditional keyword search can miss relevant passages that use different terminology. Reading hundreds of papers manually is slow, and general-purpose language models can generate unsupported answers. This project addresses these problems by retrieving relevant academic evidence before generating an answer and retaining paper identifiers and page numbers for inspection.

## Dataset

The corpus consists of research PDFs obtained from arXiv and locally supplied files. Each document is processed page by page and stored as metadata and overlapping text chunks with vector embeddings.

The following figures are from the recorded application dashboard and ingestion verification, not a live database query.

| Metric | Recorded value |
| --- | ---: |
| Research papers | 500 |
| Indexed text chunks | 22,458 |
| Papers represented in chunks | 500 |
| Average chunks per paper | 44.92 |
| Chunks with missing embeddings | 0 |
| Paper indexing coverage | 100% |
| Embedding completeness | 100% |

Coverage measures database completeness, not retrieval accuracy or answer correctness.

## Tools and Technologies

| Layer | Technology |
| --- | --- |
| Frontend | React, TypeScript, Vite |
| API | FastAPI, Uvicorn |
| Backend | Python |
| Database | PostgreSQL 18, pgvector |
| Database connectivity | psycopg2 |
| Infrastructure | Docker |
| PDF extraction | PyMuPDF |
| Embeddings | Sentence Transformers, `BAAI/bge-small-en-v1.5` |
| Answer generation | Gemini, `google-genai` SDK |
| Research source | arXiv and local PDF files |
| Database administration | pgAdmin |

## Methods

### System architecture

```mermaid
flowchart TD
    PDF[Research PDFs / arXiv] --> ING[PDF ingestion]
    ING --> EXT[Page-wise extraction and cleaning]
    EXT --> CH[Page-aware chunking]
    CH --> EMB[BGE embedding model]
    EMB --> DB[(PostgreSQL + pgvector)]
    UI[React research workspace] <-->|HTTP / JSON| API[FastAPI]
    API --> RET[Semantic retrieval]
    RET --> QE[Question embedding]
    QE --> DB
    DB --> RET
    RET --> GEN[Gemini answer generation]
    GEN --> VAL[Citation and claim verification]
    VAL --> API
    RET --> API
```

### 1. PDF ingestion

PDFs are read page by page. Extracted text is cleaned, split into overlapping chunks and converted into normalized embeddings. Paper metadata and chunk records are inserted into PostgreSQL. Intermediate extraction, chunk and embedding files are retained for inspection.

| Configuration | Value |
| --- | --- |
| Chunk size | 1,500 characters |
| Chunk overlap | 200 characters |
| Embedding dimensions | 384 |
| Embedding batch size | 32 |
| Default CLI retrieval count | 5 |
| Distance metric | Cosine distance |

Existing-paper checks and conflict-safe inserts help avoid duplicate records during repeated ingestion. This is not a guarantee of recovery from every possible partial import.

### 2. Semantic retrieval

The question is encoded using the same embedding model as the indexed passages. PostgreSQL ranks stored vectors using pgvector's cosine-distance operator (`<=>`). Lower distance indicates a closer vector match; it is not a calibrated probability of relevance.

```sql
SELECT chunk_id, paper_id, page_number, chunk_text,
       embedding <=> %s::vector AS distance
FROM paper_chunks
ORDER BY distance
LIMIT 5;
```

The `%s` placeholder is supplied through psycopg2 using the generated question vector.

### 3. Retrieval-augmented generation

Retrieved passages and the user question are supplied to Gemini. The backend generates an answer, checks cited paper/page pairs against retrieved sources, assesses the original question where applicable, and verifies answer claims against available evidence. Citation format: `(Paper PAPER_ID, p. PAGE_NUMBER)`.

Citation matching and model-assisted verification improve traceability but do not guarantee factual correctness.

### Database design

```mermaid
erDiagram
    PAPERS ||--o{ PAPER_CHUNKS : contains
    PAPERS {
        text paper_id PK
        text source
        text pdf_path
        int total_pages
    }
    PAPER_CHUNKS {
        text chunk_id PK
        text paper_id FK
        int page_number
        int chunk_number
        text chunk_text
        vector embedding
    }
```

The diagram describes the core documented columns; the deployed schema may contain additional metadata. Embeddings use `vector(384)`. A paper can have multiple chunks, with page numbers retained for source attribution.

## Key Insights

- All 500 papers in the recorded collection have indexed chunks.
- The collection averages 44.92 chunks per paper (22,458 / 500).
- No indexed chunks had missing embeddings in the recorded dashboard.
- Page-aware chunking enables source attribution; overlapping chunks help preserve context at boundaries.
- Semantic search ranks passages by cosine distance rather than exact keyword matches.
- These completeness metrics do not establish retrieval precision or answer accuracy.

## Dashboard / Model / Output

| Page | Purpose |
| --- | --- |
| Dashboard | Collection metrics and quick access to research tools |
| Library | Browse paper identifiers, sources, pages and indexing status |
| Chat | Ask research questions and inspect supporting evidence |
| Search | Retrieve relevant passages without generating an answer |
| Settings | Backend connection configuration and diagnostics |

**Model:** `BAAI/bge-small-en-v1.5` generates 384-dimensional embeddings; Gemini generates answers from retrieved passages. Both are pretrained models, not models trained from scratch for this project.

**Example input:** What is artificial intelligence and what are its major applications?

In a recorded semantic search test, the top result was `new_file_page1_chunk1` (paper `new_file`, page 1), with cosine distance 0.2006. The result illustrates retrieval and source attribution, not a measured accuracy score.

The dashboard reports collection size, indexing coverage and embedding completeness. The chat interface presents generated answers and supporting evidence; the search interface returns ranked excerpts without answer generation.

## How to Run This Project

### Prerequisites

- Python and pip, with versions compatible with the installed dependencies
- Node.js and npm
- Docker Desktop or Docker Engine
- A Gemini API key for answer generation
- Access to text-based research PDFs and the existing database, or a separately initialized compatible schema

The commands below target Windows PowerShell and the documented local development setup.

### 1. Clone the repository

```powershell
git clone https://github.com/kanhasharma90/AI-RESEARCH-PAPER-INTELLIGENCE-ASSISTANT.git
cd AI-RESEARCH-PAPER-INTELLIGENCE-ASSISTANT
```

### 2. Install Python dependencies

Use the repository's dependency manifest if present. Otherwise, the documented core dependencies can be installed with:

```powershell
python -m pip install pymupdf psycopg2-binary sentence-transformers google-genai fastapi "uvicorn[standard]" arxiv
```

### 3. Start PostgreSQL

For the existing development database:

```powershell
docker start research-postgres
```

| Setting | Local value |
| --- | --- |
| Container | `research-postgres` |
| Image | `pgvector/pgvector:pg18` |
| Host | `localhost` |
| Host port | `5433` |
| Database | `research_paper_assistant` |

For a fresh installation, provision PostgreSQL with pgvector, create the database and initialize a compatible schema using the repository's database setup or a schema-only export from an existing installation. Enable the extension in the target database:

```sql
CREATE EXTENSION IF NOT EXISTS vector;
```

A fresh container alone does not create the application tables or populate the corpus. A versioned schema bootstrap and dependency lockfile should be confirmed before treating this as a fully reproducible installation. Never reset an existing database to match the recorded dataset counts.

### 4. Configure Gemini and start the backend

In the project root, open a PowerShell terminal:

```powershell
$env:GEMINI_API_KEY = Read-Host "Enter your Gemini API key"
python -m uvicorn api:app --reload
```

Keep the key local. The variable is scoped to the current terminal session. Use the Gemini model configured in the existing backend and ensure it is available to your account.

- API: http://127.0.0.1:8000/
- Interactive API documentation: http://127.0.0.1:8000/docs

### 5. Start the frontend

Open a second terminal in the project root:

```powershell
cd frontend
npm install
npm run dev
```

If required, create or update `frontend/.env`:

```dotenv
VITE_API_BASE_URL=http://127.0.0.1:8000
```

Restart Vite after changing its environment configuration. Open the URL printed by Vite (typically http://localhost:5173/). Keep both servers running. The backend must allow the frontend origin through CORS.

## Usage

### Index new research papers

Place text-based PDFs in `dataset/papers/`, then run from the project root:

```powershell
python ingest_pdfs.py
```

Inspect `ingestion.log` and `ingestion_failures.log` for processing results. Refresh the research library after successful ingestion. The CLI workflow is the documented ingestion path; browser-based upload support is not confirmed.

### Run standalone tools

```powershell
python semantic_search.py
python rag_assistant.py
```

Example questions:

- What are the major challenges in deep learning?
- What is motion planning among dynamic decision-making agents?
- What are the major applications of artificial intelligence?

### API integration

The documented API includes a root status route, a health route and a research chat endpoint. The running Swagger documentation is the authoritative reference for the current routes and response schemas, including any later library or search endpoints.

Example chat request:

```http
POST /chat
Content-Type: application/json
```

```json
{
  "question": "What are the major challenges in deep learning?",
  "top_k": 5
}
```

The documented chat contract includes `answer`, `sources`, `citation_validation`, `question_assessment`, `claim_verification` and `warnings`. Optional fields should be handled defensively by API clients.

### Repository structure

Key documented files and directories (not an exhaustive listing):

```text
.
├── api.py                    # HTTP API integration
├── rag_assistant.py          # Retrieval, generation and verification
├── semantic_search.py        # Standalone semantic search
├── ingest_pdfs.py            # Incremental ingestion pipeline
├── download_arxiv.py         # Research paper acquisition
├── extract_pdfs.py           # PDF text extraction
├── chunk_text.py             # Text chunking
├── generate_embeddings.py    # Embedding generation
├── load_one_paper.py         # Database loading utility
├── verify_database.py        # Database verification utility
├── frontend/                 # React application
└── dataset/
    ├── papers/
    ├── extracted_text/
    ├── chunks/
    └── embeddings/
```

## Results & Conclusion

The documented ingestion test added one new PDF to an existing collection of 499 papers, producing 15 additional chunks. A repeat ingestion run skipped all 500 existing PDFs without inserting additional rows. Semantic retrieval and RAG regression tests were reported successful.

Read-only database checks:

```sql
SELECT COUNT(*) AS total_papers FROM papers;
SELECT COUNT(*) AS total_chunks FROM paper_chunks;
SELECT COUNT(DISTINCT paper_id) AS papers_with_chunks FROM paper_chunks;
SELECT COUNT(*) AS missing_embeddings
FROM paper_chunks WHERE embedding IS NULL;

SELECT paper_id, COUNT(*) AS chunk_count
FROM paper_chunks
GROUP BY paper_id
ORDER BY chunk_count DESC;
```

These checks support ingestion verification and exploratory data analysis. They do not replace a labeled retrieval benchmark or systematic answer-quality evaluation.

The project demonstrates an integrated research workflow from PDF ingestion to semantic retrieval and evidence-grounded answer generation. The recorded dataset and incremental ingestion tests establish indexing completeness and repeat-run behavior for the tested collection. A formal retrieval benchmark and systematic answer-quality evaluation remain outstanding.

### Security and limitations

- This is a local development application without confirmed authentication; do not expose it to untrusted networks.
- Keep API keys, database credentials, private environment files and local key files out of Git.
- Scanned PDFs require OCR, which is not part of the confirmed ingestion pipeline.
- Browser-based PDF upload is not confirmed; the documented ingestion workflow uses the CLI.
- Citation and claim checks do not guarantee factual correctness.

## Future Work

- Browser-based PDF upload with safe background ingestion and progress reporting.
- OCR for scanned research papers.
- Hybrid keyword and vector retrieval, with reranking.
- Richer metadata, including titles, authors and publication dates.
- Retrieval and answer-quality benchmarks.
- Versioned database migrations, dependency locking, automated tests and deployment hardening.

## Author & Contact

**Kanha Sharma** — B.Tech, Computer Science and Engineering

- GitHub: [kanhasharma90](https://github.com/kanhasharma90)
- Repository: [AI Research Paper Intelligence Assistant](https://github.com/kanhasharma90/AI-RESEARCH-PAPER-INTELLIGENCE-ASSISTANT)
