# Cost-Optimized AI Coding Playbook: High Reasoning with Strict ZDR & No Model Training

A practical reference guide for balancing programming reasoning quality against token spend while maintaining **Zero Data Retention (ZDR)** and **zero prompt/model training**.

---

## 1. Core Architecture: Build vs. Plan Split

Separating fast code execution (**Build Mode**) from deep architectural thinking (**Plan Mode**) prevents expensive reasoning models from burning tokens on routine edits, boilerplate, and tool calls.

### Recommended Model Lineup (All ZDR + No Training)

| Mode | Role | Primary Models | Provider & Hosting | Context | Input / Cached (per 1M) | Output (per 1M) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Build** | Fast edits, boilerplate, test runs | `deepseek-ai/DeepSeek-V4.1-Flash-1017` | DeepInfra (Direct ZDR) | 1024k | $0.098 / $0.0029 | $0.294 |
| **Build** | UI screenshots, mockups, visual bugs | `zai-org/GLM-5.3-Flash` | DeepInfra (Direct ZDR) | 1024k | $0.090 / $0.0180 | $0.300 |
| **Plan** | Default multi-file & repo planning | `zai-org/GLM-5.3` | DeepInfra (Direct ZDR) | 1024k | $0.563 / $0.1250 | $2.500 |
| **Plan** | Alternative repo-wide planner | `deepseek-ai/DeepSeek-V4-Pro` | DeepInfra (Direct ZDR) | 1024k | $1.300 / $0.1000 | $2.600 |
| **Plan** | Isolated surgical logic (<30k tokens) | `Qwen/Qwen3.8-27B` | DeepInfra (Direct ZDR) | 262k | $0.150 / $0.0370 | $1.880 |
| **Plan** | Escalation for stubborn bugs / vision | `moonshotai/Kimi-K3.1-Pro` | DeepInfra (Direct ZDR) | 1024k | $1.900 / $0.1900 | $9.500 |

---

## 2. Privacy & ZDR Rules by Provider

### A. DeepInfra (Pay-As-You-Go)
* **Directly Hosted Open-Weight Models (DeepSeek, GLM, Kimi, Qwen, MiMo):**
  * **Retention:** **0 days (ZDR)**. Requests are held strictly in volatile GPU memory during inference and wiped immediately after response generation.
  * **Training:** **None**. DeepInfra does not train on submitted prompts or outputs.
  * **Exceptions to avoid:** Do not opt into paid persistent prompt caching or bulk/batch disk endpoints if strict in-memory statelessness is required.
* **Proxied Third-Party Models (Anthropic Claude, Google):**
  * **Avoid for strict ZDR:** DeepInfra forwards these requests upstream, inheriting Anthropic's or Google's retention policies instead of DeepInfra's ZDR perimeter.

### B. OpenCode Go ($10/mo Flat Subscription)
* **Default US & EU Regional Lock (`Settings > Privacy`):**
  * **GLM-5.3, GLM-5.3-Flash, Kimi K3.1 Pro, Qwen4 Max:** Hosted in US/EU with **0-day ZDR** and **no model training**.
* **DeepSeek Caveat (`0 days*`):**
  * DeepSeek V4.1 Flash and DeepSeek V4 Pro are blocked under the default US/EU filter. Enabling **Global** routing unlocks them under signed provider ZDR agreements (`0 days*`, no training), whereas DeepInfra runs DeepSeek directly on its own hardware.
* **Proprietary Models on Go:**
  * GPT, Claude, and Grok endpoints on OpenCode Go carry **30-day vendor log retention**—keep them disabled for strict ZDR workflows.

---

## 3. Controlling the #1 Cost Driver: Thinking Tokens

Internal chain-of-thought (`reasoning_content`) tokens are billed at **full output token rates** (2x–12x more expensive than input tokens) and frequently represent **40%–95% of total request cost** on focused prompts.

### `reasoning_effort` Tuning Matrix

| Mode / Scenario | Target Models | `reasoning_effort` | Why |
| :--- | :--- | :--- | :--- |
| **Build Mode** | `DeepSeek-V4.1-Flash-1017`, `GLM-5.3-Flash` | `"none"` or `"low"` | Plan is already finalized; prevents wasted thinking tokens on syntax and file writes. |
| **Standard Plan Mode** | `GLM-5.3`, `DeepSeek-V4-Pro` | `"medium"` | Balances multi-step architectural reasoning without runaway thinking loops. |
| **Isolated Surgical Plan** | `Qwen3.8-27B` | `"medium"` (or `"high"` for hard algorithms) | Dense 27B parameters excel on small, noise-free slices without paying MoE overhead. |
| **Escalation Plan** | `Kimi-K3.1-Pro` | `"medium"` -> `"high"` | Used only when `GLM-5.3` and `DeepSeek-V4-Pro` stall on complex refactors or UI bugs. |

---

## 4. Context Isolation & Repo Graphing Strategy

Feeding smaller, high-signal context both improves reasoning accuracy and drops per-call costs to pennies.

### Step 1: Graph the Repository Cheaply (50+ File Repos)
* Use a structural knowledge graph tool (such as **Graphify**) to map AST dependencies, schemas, and configs into `GRAPH_REPORT.md` and `graph.json`.
* **Critical Cost Rule:** Always run initial indexing (`/graphify .`) and updates (`graphify update .`) using **`DeepSeek-V4.1-Flash-1017`** at `reasoning_effort: "low"` or `"none"`. Never index a repo using an expensive Plan model.
* **Skip on small repos (<25 files):** When the whole codebase fits under ~20k tokens, graph overhead adds extra tool round-trips without meaningful savings.

### Step 2: Isolate Context Before Planning
1. Have your Planner query `GRAPH_REPORT.md` or run targeted graph lookups instead of broad `grep`/`glob` file sweeps.
2. Extract only the **exact 2–3 relevant files, interfaces/types, and stack traces** (<15k–30k tokens total).
3. Pass that isolated slice into **`Qwen3.8-27B`** or **`GLM-5.3`** in a **fresh, stateless session** (avoid carrying long multi-turn debugging histories).

### Step 3: Constrain Plan Output Format
Include a concise system instruction in Plan mode to trim visible output tokens:
> *"Return only affected file paths, edge cases, data-flow changes, and a numbered step-by-step diff plan. Omit conversational filler and restated code."*

---

## 5. Billing Strategy: Pay-As-You-Go vs. Flat Subscription

* **Choose DeepInfra Pay-As-You-Go if:**
  * You want **hardware-level ZDR on DeepSeek**, access to **`Qwen3.8-27B`**, zero 5-hour rolling rate-limit lockouts, and spend under ~$10–$15/month via isolated context + tuned `reasoning_effort`.
  * *Tip:* Enable DeepInfra's **Flex tier (0.8x pricing)** for non-urgent batch/background planning tasks if up to 10-minute queuing is acceptable.
* **Choose OpenCode Go ($10/mo) if:**
  * You prefer a hard $10/month spending ceiling, primarily use **`GLM-5.3-Flash` + `GLM-5.3` + `Kimi K3.1 Pro`** under US/EU 0-day ZDR, and work comfortably within 5-hour rolling request windows.
* **Hybrid Setup (Best of Both):**
  * Route high-volume **GLM-5.3 / Kimi K3.1 Pro** sessions through **OpenCode Go ($10/mo)** while keeping **DeepInfra** configured as a pay-as-you-go fallback for **DeepSeek-V4.1-Flash-1017**, **DeepSeek-V4-Pro**, and **`Qwen3.8-27B`**.
