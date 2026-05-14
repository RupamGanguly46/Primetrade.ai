# Primetrade.ai — Implementation Plan (Part 2: API & Agent Design)

## API Endpoints

### Homepage Router (`/api/homepage`)

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/homepage` | Returns full precomputed JSON (Q&As, graphs, insights, code, dataset previews) | No |
| GET | `/api/homepage/dataset/{name}` | Returns paginated CSV data for DataGrid (fear_greed or historical) | No |
| GET | `/api/homepage/download/{name}` | Download raw CSV file | No |

### Auth Router (`/api/auth`)

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/auth/verify` | Verifies Firebase ID token, returns user info | Firebase Token |

### Workspace Router (`/api/workspace`)

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/workspace/upload` | Upload CSV files (multipart) | Yes |
| GET | `/api/workspace/files` | List uploaded + cleaned files | Yes |
| DELETE | `/api/workspace/files/{id}` | Delete uploaded file | Yes |
| GET | `/api/workspace/files/{id}/download` | Download file | Yes |
| POST | `/api/workspace/chat` | Send prompt to agent, get response | Yes |
| GET | `/api/workspace/graphs` | List generated graphs for session | Yes |
| GET | `/api/workspace/graphs/{filename}` | Serve graph image | Yes |

### Static Files
| Path | Description |
|------|-------------|
| `/static/precomputed/graphs/{file}` | Homepage pre-generated graphs |
| `/static/graphs/{file}` | Workspace-generated graphs |
| `/static/cleaned/{file}` | Cleaned CSV downloads |

---

## LangGraph Agent Architecture

### State Schema
```python
class WorkspaceState(TypedDict):
    messages: list              # Conversation history
    uploaded_files: list[str]   # Paths to uploaded CSVs
    file_summaries: dict        # Column info, shape, dtypes per file
    current_task: str           # "full_analysis" | "question" | "update_section"
    generated_graphs: list      # Paths to generated graph images
    generated_code: list        # Python code strings that were executed
    insights: list[str]         # Generated insight bullet points
    conclusions: str            # Summary conclusion
    qa_pairs: list[dict]        # {question, answer} pairs
    cleaned_files: list[str]    # Paths to cleaned CSVs
    error: str | None
```

### Graph Nodes

```
START → router_node → [branch]
                        ├── question_node → END (just answer, no section changes)
                        ├── full_analysis_node → data_profiler_node → cleaner_node → graph_coder_node → insight_node → END
                        └── targeted_node → [specific section update] → END
```

**1. router_node**
- Input: user message + state
- Decides: Is this a question? New data uploaded? Request to update graphs/insights?
- Sets `current_task` field

**2. data_profiler_node**
- Reads uploaded CSVs with pandas (only head + dtypes + describe, NOT full data)
- Stores column metadata in `file_summaries`
- Detects relationships between files (shared date columns, etc.)

**3. cleaner_node**
- Uses `data_tools.py` functions (not LLM tokens):
  - Drop duplicates, handle nulls, parse dates, normalize column names
- Saves cleaned CSVs to `static/cleaned/`
- Updates `cleaned_files` in state

**4. graph_coder_node**
- LLM writes matplotlib/seaborn Python code based on file_summaries
- Code is executed via `code_executor.py` (subprocess, 30s timeout)
- Generated PNGs saved to `static/graphs/`
- Both the code and graph paths stored in state

**5. insight_node**
- LLM receives file_summaries + graph descriptions
- Generates Q&A pairs, insights, and conclusions
- Stores in state

**6. question_node**
- LLM answers based on conversation history + file_summaries
- Does NOT modify graphs/insights/files sections
- Only adds to messages

### Key Design Decisions
- **Token Efficiency**: Agent never sees raw CSV data. Only `df.head()`, `df.describe()`, `df.dtypes`, and `df.shape` are passed to LLM.
- **Tool-based cleaning**: Pandas operations run via tools, not LLM-generated code, to avoid token waste.
- **Code execution for graphs**: LLM writes code, subprocess executes it. This ensures real matplotlib output.
- **Multi-turn**: Full conversation history maintained in state. Router re-evaluates intent each turn.

---

## Precompute Script (`scripts/precompute.py`)

This runs ONCE before deployment to generate homepage demo content.

### Steps:
1. Load both CSVs
2. Parse dates: `Timestamp IST` → datetime, merge with `fear_greed_index` on date
3. Generate these analyses:

### Pre-computed Graphs (8-10 PNGs):
1. **Fear & Greed Index Over Time** — line chart with colored bands
2. **Sentiment Distribution** — pie/donut chart of classifications
3. **Daily Trading Volume by Sentiment** — bar chart (total Size USD per sentiment class)
4. **PnL Distribution by Sentiment** — box plot
5. **Top 10 Most Traded Coins** — horizontal bar chart
6. **Win Rate by Sentiment** — grouped bar (% profitable trades per sentiment)
7. **Average Trade Size by Direction** — bar chart (Open Long vs Close Long vs Open Short etc.)
8. **Cumulative PnL Over Time** — line chart colored by sentiment background
9. **Trader Performance Heatmap** — top 10 accounts x sentiment, avg PnL
10. **Long vs Short Profitability by Sentiment** — grouped bar

### Pre-computed Q&As (6-8 pairs):
- "How does market sentiment affect trader profitability?"
- "Which trading direction is most common during Extreme Fear?"
- "What are the top performing coins by total PnL?"
- "Do traders take larger positions during Greed or Fear?"
- "What is the win rate across different sentiment levels?"
- "How does leverage usage correlate with sentiment?"
- "Which accounts are the most profitable, and in what conditions?"
- "Is there a contrarian advantage — do traders profit more against sentiment?"

### Pre-computed Insights:
- Key statistical findings from the merged analysis
- Notable patterns and anomalies
- Trading strategy implications

### Output:
- `precomputed/homepage_data.json` — all Q&As, insights, conclusions, code snippets, graph filenames
- `precomputed/graphs/*.png` — all graph images
