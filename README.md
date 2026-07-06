# AlphaBeta Spend — E-Commerce A/B Testing & Experimentation Analytics Platform

This is an end-to-end self-serve Experimentation & A/B Testing Platform. It is designed to replace gut-feel decisions with statistical rigor, featuring deterministic hashing randomization, sample ratio mismatch (SRM) checks, CUPED-adjusted variance reduction, sequential peeking boundaries (O'Brien-Fleming), safety guardrails monitoring, and generative AI stakeholder decision memos.

---

## 🛠️ Tech Stack & Architecture

* **Backend**: Java 21+, Spring Boot MVC, Spring Data MongoDB.
* **Database**: MongoDB (runs locally on port `27017` in database `ab_testing`).
* **Frontend**: Next.js 16 (App Router), React 19, Tailwind CSS v4, Recharts (for charts), Lucide React.
* **LLM Engine**: Google Gemini API (`gemini-1.5-flash`) via REST API calls.

---

## 🚀 Setup & Launch Guide

### 1. Database (MongoDB)
Ensure MongoDB is running locally:
```bash
mongod --dbpath <data_path> --port 27017
```

### 2. Backend (Spring Boot)
Configure the backend in `backend/src/main/resources/application.properties` (or set `GEMINI_API_KEY` env var).
Run the backend server (starts on `http://localhost:8081`):
```bash
cd backend
mvn clean spring-boot:run
```

### 3. Frontend (Next.js)
Install dependencies and run the development server (starts on `http://localhost:3000`):
```bash
cd frontend
npm install --legacy-peer-deps
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) for the clinic landing page, and [http://localhost:3000/dashboard](http://localhost:3000/dashboard) to access the Experimentation Analytics Dashboard directly.

---

## 📊 Statistical Formulas & Assumptions

### 1. Sample Size Calculation
Given baseline conversion rate $p$, Minimum Detectable Effect $\Delta$, Significance Level $\alpha$, and Statistical Power $(1 - \beta)$:
$$n = \frac{(Z_{\alpha/2} + Z_{\beta})^2 \cdot [p(1-p) + (p+\Delta)(1-p-\Delta)]}{\Delta^2}$$

### 2. Welch's T-Test (Unequal Variances)
Used for continuous metrics (e.g. latency, revenue). Degrees of freedom calculated via Welch-Satterthwaite equation:
$$t = \frac{\bar{X}_1 - \bar{X}_2}{\sqrt{\frac{s_1^2}{n_1} + \frac{s_2^2}{n_2}}}$$

### 3. Sample Ratio Mismatch (SRM) Goodness-of-Fit
A Chi-Square test compares observed user counts $O_i$ against expected user counts $E_i$ based on traffic allocation splits:
$$\chi^2 = \sum \frac{(O_i - E_i)^2}{E_i}$$
If the resulting p-value is $< 0.01$, a randomization mismatch warning is raised in the dashboard.

### 4. CUPED Variance Reduction
Adjusts post-experiment metrics using covariance with historical pre-experiment values to reduce variance:
$$Y_{cuped} = Y_{post} - \theta \cdot (X_{pre} - \mu_{pre})$$
$$\theta = \frac{Cov(Y_{post}, X_{pre})}{Var(X_{pre})}$$

### 5. O'Brien-Fleming Sequential Peeking
Limits alpha-spending inflation when monitoring data mid-test at information fraction $t$:
$$Z_{crit} = \frac{Z_{\alpha/2}}{\sqrt{t}}$$

---

## 🤖 LLM Prompts Used

### 1. Results Decision Memo
```text
Given this experiment summary — hypothesis, primary metric lift, p-value, confidence interval, sample size achieved vs. required, and guardrail metric status — write a plain-English memo for a non-technical stakeholder covering: what changed, whether the result can be trusted, and a ship / hold / kill recommendation with reasoning.
Data: <experiment_json>
```

### 2. Anomaly Root-Cause Explanation
```text
Given this metric time series and the point where it deviates from its historical pattern during an active experiment, suggest up to three plausible operational or statistical explanations (novelty effect, instrumentation bug, external event, real treatment effect).
Data: <metric_series_json>
```
