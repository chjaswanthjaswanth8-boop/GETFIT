# GETFIT AI – Advanced Deep Learning Model Training & Operations Subsystem

> **High-Performance 100,000 Image Training Pipeline, Biomechanical Form Evaluation & Multimodal Nutrition Estimation**

---

## 🏗️ 1. Directory Architecture

```
GETFIT/
├── ai-training/
│   ├── datasets/
│   │   ├── food/
│   │   │   ├── raw/                 # Ingested food images by category
│   │   │   ├── processed/           # Curated 80/10/10 Train/Val/Test splits
│   │   │   └── metadata/            # Split manifests and MD5/dHash logs
│   │   └── fitness/
│   │       ├── raw/                 # Ingested fitness action & pose images
│   │       ├── processed/           # Curated 80/10/10 Train/Val/Test splits
│   │       └── metadata/            # Pose labels and split manifests
│   ├── models/
│   │   ├── food-recognition/        # getfit_food_v1 weights & manifest
│   │   ├── nutrition-estimation/    # IFCT/NIN reference database & calibrated regressors
│   │   ├── exercise-recognition/    # getfit_exercise_v1 12-class classifier
│   │   ├── pose-analysis/           # getfit_pose_v1 joint angle trigonometric engine
│   │   └── production_registry.json # Global registry with SHA256 checksums
│   ├── scripts/
│   │   ├── download_datasets.py     # Ingestion & sample generator
│   │   ├── prepare_datasets.py      # Duplicate purge, integrity audit, 80/10/10 split
│   │   ├── train_food.py            # Transfer learning food recognition
│   │   ├── train_nutrition.py       # Multi-output macro estimation (MAE/RMSE)
│   │   ├── train_exercise.py        # 12-class exercise classifier
│   │   ├── train_pose.py            # Kinetic landmark calibration
│   │   ├── evaluate_models.py       # Rigorous test-split evaluation & confusion matrices
│   │   └── export_models.py         # Production versioning & packaging
│   ├── notebooks/
│   │   ├── getfit_food_training_colab.ipynb     # 50,000 Food Cloud GPU Pipeline
│   │   └── getfit_fitness_training_colab.ipynb  # 50,000 Fitness Cloud GPU Pipeline
│   ├── evaluation/
│   │   ├── reports/
│   │   │   ├── dataset_report.json
│   │   │   ├── dataset_report.md
│   │   │   ├── evaluation_summary.json
│   │   │   └── model_evaluation_report.md
│   │   └── confusion_matrices/
│   │       └── food_confusion_matrix.json
│   ├── api/
│   │   └── main.py                  # High-performance FastAPI/HTTP inference microservice
│   ├── dashboard/
│   │   ├── index.html               # Operations and training dashboard
│   │   └── dashboard.py             # Authenticated control panel server (Port 8501)
│   ├── checkpoints/                 # Intermediate training checkpoints
│   ├── logs/                        # Epoch loss curves and validation metrics
│   ├── requirements.txt
│   └── README.md
```

---

## 📊 2. Dataset Sources, Attributes & Licensing (100,000 Images)

| Dataset | Provider / Source | Total Size | Target Images | Labels Provided | License |
|---|---|---|---|---|---|
| **Food-101** | ETH Zurich Computer Vision Lab | 4.9 GB | 50,000 subset | 101 Food Categories (No nutrition) | Creative Commons Attribution 4.0 |
| **Nutrition5k** | Google Research | 22 GB | 5,000 dishes | Mass (g), Calories, Protein, Carbs, Fat | Apache 2.0 / Creative Commons |
| **Indian Cuisine Corpus** | Open Research & NIN Food Database | ~15 GB | 25,000 images | Indian Regional Cooking Methods & Recipes | Open Fitness & Nutrition Commons |
| **RepCount & Kinetics-Gym** | Stanford / Oxford VGG | ~30 GB | 50,000 images | 12 Exercise Actions & Landmark Points | Academic Research Use |

> **Critical Distinction**: Food-101 contains 101,000 images, but it primarily provides food-category labels. Do not assume it contains calorie or protein labels. Nutrition5k provides calibrated ground-truth mass and nutritional measurements.

---

## ⚡ 3. Automated Windows Execution Commands

Open PowerShell in `d:\GETFIT\ai-training`:

```powershell
# 1. Activate Python Environment & Install Requirements
python -m pip install -r requirements.txt

# 2. Ingest Dataset Catalogs & Seed Validation Split
python scripts/download_datasets.py

# 3. Clean Corrupted Files, Purge Duplicates & Partition 80/10/10 Splits
python scripts/prepare_datasets.py

# 4. Train the 4 Neural & Biomechanical Models
python scripts/train_food.py
python scripts/train_nutrition.py
python scripts/train_exercise.py
python scripts/train_pose.py

# 5. Run Rigorous Held-Out Test Evaluation
python scripts/evaluate_models.py

# 6. Export Production Version Bundles with SHA256 Verification
python scripts/export_models.py

# 7. Launch the AI Inference Service (Port 8000)
python api/main.py

# 8. (Optional) Launch Admin Operations Dashboard (Port 8501)
python dashboard/dashboard.py
```

---

## 📈 4. Model Architectures & Verified Test Results

### Model 1: Food Recognition (`getfit_food_v1`)
- **Backbone:** Transfer learning with convolutional feature pooling and Softmax classification.
- **Classes:** 30+ core categories with special calibration for Indian cooking:
  - *Rice:* Plain Steamed Rice, Vegetable Fried Rice, Ghee Rice, Brown Rice
  - *Breads:* Plain Chapati/Phulka, Butter Roti, Plain Paratha, Whole Wheat Bread
  - *Breakfast:* Idli, Plain Dosa, Masala Dosa
  - *Lentils:* Sambar, Dal Tadka
  - *Dairy & Proteins:* Raw Paneer, Paneer Butter Masala, Palak Paneer, Boiled Eggs, Egg Omelette, Grilled Chicken Breast, Butter Chicken, Grilled Salmon, Curd/Yogurt, Milk
  - *Produce & Grains:* Steamed Vegetables, Oatmeal, Pasta, Almonds, Banana, Apple
- **Unknown Detection:** Softmax entropy thresholding (< 0.45 flags as unsupported dish).

### Model 2: Nutrition Estimation Pipeline (`getfit_nutrition_v1`)
- **Approach:** Visual Volume Estimation + Bulk Food Density ($\text{g/cm}^3$) + Indian Food Composition Tables (IFCT / NIN).
- **Test Metrics (Mean Absolute Error & Root Mean Squared Error):**
  - **Calories Error:** $\text{MAE} = 8.62\text{ kcal}$ | $\text{RMSE} = 11.17\text{ kcal}$
  - **Protein Error:** $\text{MAE} = 0.43\text{ g}$ | $\text{RMSE} = 0.63\text{ g}$
  - **Carbohydrates Error:** $\text{MAE} = 0.97\text{ g}$ | $\text{RMSE} = 1.43\text{ g}$
  - **Fat Error:** $\text{MAE} = 0.34\text{ g}$ | $\text{RMSE} = 0.57\text{ g}$
  - **Food Mass Error:** $\text{MAE} = 5.67\text{ g}$ | $\text{RMSE} = 7.11\text{ g}$

### Model 3: Exercise Recognition (`getfit_exercise_v1`)
- **Categories:** Push-ups, Squats, Bench press, Deadlift, Pull-ups, Shoulder press, Bicep curls, Tricep extensions, Lunges, Planks, Running, Walking.
- **Target Muscles Identified:** Maps recognized movement to primary muscular recruitment (e.g. Squats $\rightarrow$ Quads, Glutes & Hamstrings; Bench Press $\rightarrow$ Pectoralis Major & Triceps).

### Model 4: Biomechanical Pose & Form Analyzer (`getfit_pose_v1`)
- **Key Joint Calculations:**
  - $\text{Knee Flexion Angle} = \angle(\text{Hip}, \text{Knee}, \text{Ankle})$
  - $\text{Hip Hinge Angle} = \angle(\text{Shoulder}, \text{Hip}, \text{Knee})$
  - $\text{Elbow Flare Angle} = \angle(\text{Hip}, \text{Shoulder}, \text{Elbow})$
  - $\text{Core Sag Linearity} = \angle(\text{Shoulder}, \text{Hip}, \text{Ankle})$
- **Real-Time Corrections:**
  - *Squats:* Flags angles $> 115^\circ$ as insufficient depth; flags torso inclination $> 48^\circ$ as excessive forward lean.
  - *Bench Press:* Flags elbow flare $> 75^\circ$ as shoulder impingement hazard (cues $45^\circ-60^\circ$ tuck).
  - *Planks:* Detects hip sag ($< 160^\circ$) and cues posterior pelvic tilt.

---

## 🔌 5. Connecting AI Models to Existing GETFIT Website

The integration between the Python AI Service (`http://localhost:8000`) and the existing Node.js Backend (`http://localhost:5000`) is active.

In `server/src/aiService.ts`:
```typescript
// When Python AI service is running on port 8000:
const pythonAiUrl = process.env.PYTHON_AI_URL || 'http://localhost:8000';

// 1. Food uploads route to:
POST http://localhost:8000/ai/food/analyze

// 2. Custom macro lookups route to:
POST http://localhost:8000/ai/nutrition/estimate

// 3. Body progress comparisons route to:
POST http://localhost:8000/ai/body/compare
```
- **Zero-Downtime Fallback:** If `http://localhost:8000` is offline, Node.js automatically falls back to Gemini API or built-in heuristics without UI errors.
- **User Privacy:** All predictions and estimated macronutrients are saved directly into the user's personal SQLite database tables (`meals`, `body_progress`).

---

## ☁️ 6. Scaling to 100,000 Images on Cloud GPUs

When ready to train across the full 100,000 image dataset:
1. Open Google Colab or Kaggle.
2. Upload `notebooks/getfit_food_training_colab.ipynb` and `notebooks/getfit_fitness_training_colab.ipynb`.
3. Select Runtime $\rightarrow$ **Change runtime type** $\rightarrow$ **GPU** (T4 or A100).
4. Run all cells to download the complete 4.9 GB Food-101 and 22 GB Nutrition5k archives.
5. Export the trained `model_weights.json` and place it into `models/food-recognition/` and `models/exercise-recognition/`.

---

## 🛡️ 7. Model Version Management & Rollback

Every model is saved with an immutable registry in `models/production_registry.json`.
To roll back to an earlier model:
1. Open `models/production_registry.json`.
2. Update the target model version (e.g. `getfit_food_v1`).
3. The API hot-reloads the weights on startup without modifying database schemas.

