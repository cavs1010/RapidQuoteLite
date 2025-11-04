# 📾 Product Requirements Document (PRD) — *RapidQuote Lite*

---

## **1. Project Overview**

**RapidQuote Lite** is a lightweight weekend project designed to explore the integration of **LangGraph**, **React**, and **Supabase**.
The goal is to learn how to use **interrupts**, handle **human-in-the-loop flows**, and **persist graph state** across sessions — all through a minimalist quote-generation interface for coffee export requests.

---

## **2. Objectives & Goals**

### **Learning Objectives**

* Understand how to pause and resume LangGraph execution using `interrupt()`.
* Persist the **graph state** using **Supabase (Postgres)**.
* Stream updates from LangGraph to React using LangSmith’s `useStream()` hook.
* Implement UI-based decision points (approval or edit) during graph execution.

### **Functional Goals**

* Generate a coffee export quote from user input.
* Pause execution before final confirmation to allow human review.
* Support both **approval** ✅ and **change/edit** ✏️ flows.
* Resume LangGraph and persist the final result to Supabase.
* Display a list of all quotes created during the session.

---

## **3. Target User / Persona**

Target user:
Someone who wants to quickly generate and approve coffee export quotes — no login or complexity, just a one-screen, intuitive app.

* **No authentication**
* **Single-session, local execution**
* **Designed for learning and rapid prototyping**

---

## **4. Scope**

### ✅ **In-Scope**

* Quote input form & preview screen.
* LangGraph workflow with interrupts and resumption.
* Supabase persistence for quotes only. LangGraph uses default local checkpointing.
* React UI built with TailwindCSS.
* Local execution (no external deployment needed).

### ❌ **Out-of-Scope**

* Authentication / user management.
* Payment processing, PDF exports, or API integrations.
* Multi-item quotes or detailed line-items.
* Any design or performance optimizations beyond minimal aesthetics.

---

## **5. Core Features & User Stories**

| ID | Feature          | User Story                                                  | Priority |
| -- | ---------------- | ----------------------------------------------------------- | -------- |
| F1 | Quote creation   | As a user, I can input coffee details and generate a quote. | ⭐⭐⭐⭐     |
| F2 | Interrupt review | The app pauses and shows a quote preview for approval/edit. | ⭐⭐⭐⭐     |
| F3 | Edit quote       | I can modify quote fields before confirming.                | ⭐⭐⭐      |
| F4 | Approve quote    | I can approve the quote and persist it to Supabase.         | ⭐⭐⭐⭐     |
| F5 | Past quotes      | I can see all quotes I’ve created or modified.              | ⭐⭐       |

---

## **6. Interrupt Flow & State Management**

### **Concept**

1. LangGraph runs until reaching an **interrupt node** after generating a quote.
2. The current graph state is **checkpointed** locally by LangGraph's default checkpointer (`.langgraph_api` folder).
3. The React UI displays a **Quote Review Card** showing the draft quote.
4. User decides:

   * **Approve** ✅ → Continue to finalize and persist as `approved`.
   * **Change Details** ✏️ → Modify inputs → Resume graph in *edit mode* → Regenerate quote.
5. The updated quote is checkpointed again, allowing multiple edit-approve cycles.

### **Example Node Sequence**

```
start
 ├── collect_input
 ├── generate_quote
 ├── interrupt("ReviewQuote")
 │       ├── if user_action == "approve" → finalize_quote → save_quote(approved)
 │       └── if user_action == "edit" → regenerate_quote → interrupt("ReviewQuote") [loop]
 └── end
```

### **Graph Logic**

* Each `interrupt()` automatically stores a serialized **graph state** using LangGraph's default local checkpointer (creates `.langgraph_api` folder automatically).
* The **thread_id** links checkpoints and quote records.
* When resumed, LangGraph restores the last checkpoint and continues execution from the same node.
* Multiple interrupt cycles simulate an iterative review process with persistence.

---

## **7. UI / UX Flow**

| Step | UI Component                | Description                                                    | LangGraph Interaction              |
| ---- | --------------------------- | -------------------------------------------------------------- | ---------------------------------- |
| 1    | **Input Form**              | User enters customer name, coffee type, quantity, total price. | Starts a new thread & run.         |
| 2    | **Quote Generation Screen** | Displays loading animation while LangGraph generates quote.    | Executes until `interrupt()`.      |
| 3    | **Quote Review Card**       | Shows generated quote with “Approve” and “Change Details.”     | UI listens for interrupt event.    |
| 4A   | ✅ **Approve**               | Saves approved quote; marks `status = approved`.               | Resume graph → `finalize_quote`.   |
| 4B   | ✏️ **Change Details**       | Opens inline form to edit data; regenerates quote.             | Resume graph → `regenerate_quote`. |
| 5    | **Confirmation Card**       | Displays success message and updates Supabase.                 | Ends run.                          |
| 6    | **Past Quotes List**        | Shows all quotes in Supabase (`draft`, `edited`, `approved`).  | Fetch from database.               |

---

## **8. Data Model & Persistence**

### **Tables Overview**

| Table               | Purpose                                                     |
| ------------------- | ----------------------------------------------------------- |
| `threads`           | Tracks each quote-generation session.                       |
| `quotes`            | Stores all quote details (customer, coffee, price, status). |
| `.langgraph_api` folder | Automatically created by LangGraph's default checkpointer to persist workflow state during interrupts. Local storage with pickle files. |

### **SQL Schema**

```sql
CREATE TABLE public.threads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_session TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.quotes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  thread_id UUID REFERENCES public.threads(id) ON DELETE CASCADE,
  customer_name TEXT NOT NULL,
  coffee_type TEXT NOT NULL,
  quantity_kg NUMERIC(10,2) NOT NULL,
  price_total NUMERIC(10,2),
  status TEXT DEFAULT 'draft',        -- draft | edited | approved
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Note: No checkpoint table needed in Supabase!
-- LangGraph automatically creates local checkpoint storage (.langgraph_api folder)
-- when no explicit checkpointer is provided to compile(). This is simpler and
-- sufficient for this learning project. Supabase is ONLY used for threads and quotes.
```

### **Minimal ERD Diagram**

```
┌──────────────────────┐
│      threads         │
│──────────────────────│
│ id (PK)              │
│ user_session         │
│ created_at           │
└─────────┬────────────┘
          │ 1-to-many
          │
┌─────────▼────────────┐
│       quotes          │
│──────────────────────│
│ id (PK)              │
│ thread_id (FK)       │
│ customer_name        │
│ coffee_type          │
│ quantity_kg          │
│ price_total          │
│ status (draft/edited/approved) │
└─────────┬────────────┘
          │ 1-to-many
          │
-- Note: Checkpoints are stored locally in .langgraph_api folder
-- (automatically created by LangGraph, not in Supabase)
```

---

## **9. Tech Stack & Architecture**

| Layer          | Tool                    | Purpose                         |
| -------------- | ----------------------- | ------------------------------- |
| **Frontend**   | React + TailwindCSS     | Input, review, and history UI.  |
| **Backend**    | Node.js (LangGraph)     | Graph logic + interrupt/resume. |
| **Database**   | Supabase (Postgres)     | Stores threads + quotes only. Checkpoints use local storage. |
| **Streaming**  | LangSmith `useStream()` | Real-time updates from graph.   |
| **Deployment** | Local environment       | Fast iteration and testing.     |

---

## **10. Aesthetics & Design**

* **Theme:** Minimalist with **earthy tones** (sand, beige, brown, olive).
* **Typography:** Clean sans-serif (Inter / Open Sans).
* **Layout:** Card-based design, soft shadows, rounded corners.
* **UX:**

  * No clutter, immediate feedback on actions.
  * Inline edits for changed quotes.
  * Responsive (single-column mobile layout).
* **Inspiration:** surf/skate minimalism — calm, natural, aesthetic focus on clarity.

---

## **11. Success Criteria**

| Metric                                                   | Target |
| -------------------------------------------------------- | ------ |
| Interrupt and resume work correctly                      | ✅      |
| Quote data saved and loaded from Supabase                | ✅      |
| Edit (non-approval) path regenerates new quote correctly | ✅      |
| All logic runs locally within the weekend timeline       | ✅      |
| UI matches minimal, earthy visual design                 | ✅      |

---

## **12. Risks & Mitigations**

| Risk                             | Impact | Mitigation                                         |
| -------------------------------- | ------ | -------------------------------------------------- |
| Incorrect state persistence      | Medium | Validate `thread_id` mapping early.                |
| Interrupt not resuming correctly | High   | Use LangGraph checkpointer debugging logs.         |
| Time constraint                  | High   | Keep edit flow simple (single re-generation loop). |

---

## **13. Weekend Milestones**

| Day       | Goal                                                                                                                      |
| --------- | ------------------------------------------------------------------------------------------------------------------------- |
| **Day 1** | Create Supabase schema, build LangGraph nodes (`generate_quote`, `interrupt`, `finalize_quote`, `regenerate_quote`).      |
| **Day 2** | Build React UI: form → review card → edit/approve logic. Connect Supabase persistence, test both approval and edit paths. |

---

## **14. LangGraph Flow (Implementation Overview)**

### **Graph Structure**
The workflow consists of 9 nodes implementing an interrupt-resume pattern with human-in-the-loop approval:

```
welcome_node
    ↓
prepare_input_instruction
    ↓
collect_input (INTERRUPT #1)
    ↓
generate_quote
    ↓
format_quote_for_customer
    ↓
prepare_approval_request
    ↓
review_quote (INTERRUPT #2)
    ↓
route_decision
    ├─[approve]→ finalize_quote → END
    └─[edit]→ prepare_input_instruction (loop back)
```

### **Key Architecture Decisions**

1. **Interrupt Pattern**: Nodes split into preparation + interrupt pairs
   - Preparation nodes set instruction messages in state
   - Interrupt nodes pause execution for user input
   - Ensures frontend receives messages when interrupt event fires

2. **Three-Model Approach**: 
   - `QuoteInput` (Pydantic) - For LLM extraction (only user-provided fields)
   - `QuoteState` (Pydantic) - Full state for type-safe node access
   - `QuoteStateTypedDict` (TypedDict) - Required for StateGraph initialization

3. **Structured Data Extraction**: Uses `trustcall` library for robust natural language → structured data conversion with support for partial updates

4. **Message Handling**: Hardcoded formatting for welcome/quote messages (no unnecessary LLM calls)

### **Technical Details**

- **File**: `backend/workflow.py` (334 lines)
- **Imports**: `langgraph.types.interrupt`, `typing_extensions.TypedDict`
- **State Schema**: TypedDict with NotRequired fields for optional values
- **Checkpointing**: Uses LangGraph's default local storage (`.langgraph_api` folder)
- **Server**: Configured via `backend/langgraph.json` + `backend/requirements.txt`
- **Port**: localhost:2024 (default LangGraph dev server port)

---

## ✅ **Summary**

**RapidQuote Lite** teaches:

* The **core interrupt–resume flow** in LangGraph.
* How to **persist and reload graph state** with Supabase.
* How to integrate **React UI decisions** into the graph lifecycle.
* How to keep everything simple, local, and elegant — finished in a single weekend.
