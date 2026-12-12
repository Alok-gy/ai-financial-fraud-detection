# AI Financial Fraud & Anomaly Detection

End-to-end machine learning system for real-time credit card fraud detection and anomaly detection using the **Sparkov Credit Card Transactions** dataset (`fraudTrain.csv`, `fraudTest.csv`).

## Features
- **Shared Feature Engineering** (`features.py`, used by both `train_models.py` and `app.py`):
  - Transaction amount (`amt`), hour of day, day of week, cardholder age
  - Haversine distance (`distance_km`) between cardholder and merchant
  - Velocity & behavioral features: `mins_since_last_tx` and `amt_vs_avg_ratio`
  - One-hot encoded `category` and `gender`
- **Dual-Model Scoring** (`train_models.py`):
  1. **Supervised Fraud Classifier**: `RandomForestClassifier` trained with `RandomUnderSampler(sampling_strategy=0.1)` (`ROC-AUC: 0.9962`, `PR-AUC: 0.8800`, `Recall: 89.93%`)
  2. **Unsupervised Anomaly Detector**: `IsolationForest` trained on normal transactions
- **Interactive Streamlit Dashboard** (`app.py`):
  - Single-transaction scoring with rule-based **Risk Explanations**
  - Batch CSV scoring with downloadable results
  - **Live Transaction Stream Simulator** (with real fraud attack injection)
  - Visual Analytics (category & hourly fraud rates, top feature importances, ROC & PR curves)
  - **Analyst Review** tab backed by SQLite (`db.py`)
- **FastAPI REST Microservice** (`api.py`): Real-time `POST /score` and `GET /health` endpoints with automatic SQLite audit logging.
- **Docker, CI & Automated Tests**: `Dockerfile`, GitHub Actions workflow (`.github/workflows/ci.yml`), and `pytest` + FastAPI `TestClient` suite (`tests/test_project.py`).

## Setup & Usage

1. **Install dependencies**
   ```powershell
   pip install -r requirements-dev.txt
   ```

2. **Download Dataset** *(not tracked in Git due to size)*
   - Download the **Sparkov Credit Card Transactions Fraud Detection** dataset (`fraudTrain.csv`, `fraudTest.csv`) from Kaggle into the project root.

3. **Train & save the models**
   ```powershell
   python train_models.py
   ```

4. **Launch the Streamlit Dashboard**
   ```powershell
   streamlit run app.py
   ```

5. **Launch the FastAPI REST API**
   ```powershell
   uvicorn api:app --reload
   ```
   Open `http://127.0.0.1:8000/docs` for interactive Swagger API docs.

6. **Run Automated Tests**
   ```powershell
   python -m pytest -v
   ```

7. **Run with Docker**
   ```powershell
   docker build -t fraud-detection-api .
   docker run -p 8000:8000 fraud-detection-api
   ```
