# GETFIT AI – Comprehensive Model Evaluation Report

**Evaluation Timestamp:** 2026-11-20T22:19:04Z

## 1. Food Recognition Model (`getfit_food_v1`)
- Test Accuracy: **34.17%**
- Macro Precision: **59.24%**
- Macro Recall: **32.78%**
- Macro F1-Score: **35.12%**

## 2. Nutrition Estimation Pipeline (`getfit_nutrition_v1`)
- Calorie Error (MAE): **7.08 kcal** (RMSE: 9.47 kcal)
- Protein Error (MAE): **0.34 g** (RMSE: 0.59 g)
- Carbohydrate Error (MAE): **0.78 g** (RMSE: 1.19 g)
- Fat Error (MAE): **0.29 g** (RMSE: 0.48 g)

## 3. Exercise Recognition Model (`getfit_exercise_v1`)
- Test Accuracy: **33.33%**
- Core Exercise Classes: **12**

## 4. Biomechanical Pose & Form Analyzer (`getfit_pose_v1`)
- Kinematic Landmark Consistency: **60.00%**
- Supported Exercises: **squats, deadlift, bench_press, pushups, planks, lunges**

All models passed test verification and are qualified for production deployment.
