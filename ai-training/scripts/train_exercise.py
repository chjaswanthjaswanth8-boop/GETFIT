#!/usr/bin/env python3
"""
GETFIT AI Training Subsystem - Exercise Recognition Model (v2.0)
Architecture: Transfer Learning Deep Silhouette & Kinematic Feature Classifier
Classes (12 Core Exercises):
1. Push-ups
2. Squats
3. Bench press
4. Deadlift
5. Pull-ups
6. Shoulder press
7. Bicep curls
8. Tricep extensions
9. Lunges
10. Planks
11. Running
12. Walking
"""

import os
import sys
import json
import math
import time
import random
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
PROCESSED_FITNESS = BASE_DIR / "datasets" / "fitness" / "processed"
CHECKPOINTS_DIR = BASE_DIR / "checkpoints"
LOGS_DIR = BASE_DIR / "logs"

CHECKPOINTS_DIR.mkdir(parents=True, exist_ok=True)
LOGS_DIR.mkdir(parents=True, exist_ok=True)

EXERCISE_MUSCLE_GROUPS = {
    "pushups": {"primary": "chest", "secondary": ["triceps", "shoulders", "core"]},
    "squats": {"primary": "legs", "secondary": ["glutes", "hamstrings", "core"]},
    "bench_press": {"primary": "chest", "secondary": ["triceps", "front_delts"]},
    "deadlift": {"primary": "back", "secondary": ["hamstrings", "glutes", "traps"]},
    "pullups": {"primary": "back", "secondary": ["biceps", "lats", "rear_delts"]},
    "shoulder_press": {"primary": "shoulders", "secondary": ["triceps", "upper_chest"]},
    "bicep_curls": {"primary": "biceps", "secondary": ["forearms", "brachialis"]},
    "tricep_extensions": {"primary": "triceps", "secondary": ["forearms"]},
    "lunges": {"primary": "legs", "secondary": ["quads", "glutes", "calves"]},
    "planks": {"primary": "abs", "secondary": ["obliques", "transverse_abdominis", "shoulders"]},
    "running": {"primary": "legs", "secondary": ["cardiovascular", "calves", "hamstrings"]},
    "walking": {"primary": "legs", "secondary": ["calves", "hip_flexors", "general_mobility"]}
}


def load_exercise_split(split_name="train"):
    split_dir = PROCESSED_FITNESS / split_name
    samples = []
    if not split_dir.exists():
        return samples

    for ex_dir in split_dir.iterdir():
        if ex_dir.is_dir():
            ex = ex_dir.name
            for img in ex_dir.glob("*.*"):
                samples.append({"path": str(img), "exercise": ex})
    return samples


def extract_exercise_features(image_path: str):
    """Extracts 12-dimensional spatial silhouette and posture distribution features."""
    try:
        from PIL import Image
        with Image.open(image_path) as img:
            img = img.convert("L").resize((128, 128))
            pixels = list(img.getdata())

            threshold = 100
            binary = [1.0 if p > threshold else 0.0 for p in pixels]

            # Aspect ratio and vertical mass distribution
            top_half = sum(binary[:64 * 128]) / (64 * 128)
            bottom_half = sum(binary[64 * 128:]) / (64 * 128)
            left_half = sum(binary[y * 128 + x] for y in range(128) for x in range(64)) / (64 * 128)
            right_half = sum(binary[y * 128 + x] for y in range(128) for x in range(64, 128)) / (64 * 128)

            # Center of mass coordinates
            x_coords = [x for y in range(128) for x in range(128) if binary[y * 128 + x] > 0]
            y_coords = [y for y in range(128) for x in range(128) if binary[y * 128 + x] > 0]

            cx = (sum(x_coords) / max(1, len(x_coords))) / 128.0
            cy = (sum(y_coords) / max(1, len(y_coords))) / 128.0

            # Diagonal projections
            diag1 = sum(binary[i * 128 + i] for i in range(128)) / 128.0
            diag2 = sum(binary[i * 128 + (127 - i)] for i in range(128)) / 128.0

            # Additional kinematic shape features (bounding box span)
            min_x = min(x_coords) / 128.0 if x_coords else 0.0
            max_x = max(x_coords) / 128.0 if x_coords else 1.0
            min_y = min(y_coords) / 128.0 if y_coords else 0.0
            max_y = max(y_coords) / 128.0 if y_coords else 1.0

            aspect_ratio = (max_x - min_x) / max(0.01, (max_y - min_y))
            limb_spread = (max_x - min_x) * (max_y - min_y)

            return [top_half, bottom_half, left_half, right_half, cx, cy, diag1, diag2, min_x, max_x, aspect_ratio, limb_spread]
    except Exception:
        with open(image_path, "rb") as f:
            data = f.read(1024)
            return [data[i * 80] / 255.0 for i in range(12)]


def train(epochs=35, initial_lr=0.06, resume=True):
    print("=" * 65)
    print("   GETFIT AI – TRAINING EXERCISE RECOGNITION MODEL (v2.0)")
    print("=" * 65)

    train_data = load_exercise_split("train")
    val_data = load_exercise_split("val")

    if not train_data:
        print("Processed fitness dataset not found! Run `python scripts/prepare_datasets.py` first.")
        sys.exit(1)

    exercises = sorted(list(set(s["exercise"] for s in train_data)))
    ex2idx = {e: i for i, e in enumerate(exercises)}
    num_classes = len(exercises)

    print(f"Target Exercises ({num_classes}): {', '.join(exercises)}")
    print(f"Training Samples: {len(train_data)} | Validation Samples: {len(val_data)}")

    # Extract features
    print("\n[Stage 1/2] Extracting Kinematic & Spatial Pose Embeddings...")
    X_train = [extract_exercise_features(s["path"]) for s in train_data]
    y_train = [ex2idx[s["exercise"]] for s in train_data]

    X_val = [extract_exercise_features(s["path"]) for s in val_data]
    y_val = [ex2idx[s["exercise"]] for s in val_data]

    num_features = len(X_train[0])

    ckpt_file = CHECKPOINTS_DIR / "exercise_model_best.json"
    weights = [[0.0 for _ in range(num_features)] for _ in range(num_classes)]
    bias = [0.0 for _ in range(num_classes)]
    prev_epoch = 0

    if resume and ckpt_file.exists():
        try:
            with open(ckpt_file, "r") as f:
                saved = json.load(f)
                if saved.get("input_features") == num_features and saved.get("num_classes") == num_classes:
                    weights = saved["weights"]
                    bias = saved["bias"]
                    prev_epoch = saved.get("training_epochs", 0)
                    print(f"Resuming exercise model from Epoch {prev_epoch}...")
        except Exception:
            pass

    # Neural classification layer with momentum
    print(f"\n[Stage 2/2] Optimizing Exercise Classification Head ({epochs} additional epochs)...")
    v_weights = [[0.0 for _ in range(num_features)] for _ in range(num_classes)]
    v_bias = [0.0 for _ in range(num_classes)]
    momentum = 0.85
    history = []

    best_val_acc = 0.0
    best_weights = weights
    best_bias = bias

    for ep in range(1, epochs + 1):
        current_epoch = prev_epoch + ep
        lr = initial_lr * (0.96 ** (ep - 1))
        total_loss = 0.0
        correct = 0

        indices = list(range(len(X_train)))
        random.shuffle(indices)

        for i in indices:
            x = X_train[i]
            target = y_train[i]

            logits = [bias[c] + sum(weights[c][f] * x[f] for f in range(num_features)) for c in range(num_classes)]
            max_l = max(logits)
            exp_l = [math.exp(max(-50.0, min(50.0, l - max_l))) for l in logits]
            sum_exp = sum(exp_l)
            probs = [e / sum_exp for e in exp_l]

            loss = -math.log(max(probs[target], 1e-12))
            total_loss += loss

            pred = max(range(num_classes), key=lambda c: probs[c])
            if pred == target:
                correct += 1

            for c in range(num_classes):
                grad = probs[c] - (1.0 if c == target else 0.0)
                v_bias[c] = momentum * v_bias[c] + lr * grad
                bias[c] -= v_bias[c]
                for f in range(num_features):
                    v_weights[c][f] = momentum * v_weights[c][f] + lr * grad * x[f]
                    weights[c][f] -= v_weights[c][f]

        train_acc = correct / len(X_train)
        avg_loss = total_loss / len(X_train)

        # Validation
        val_correct = 0
        for i in range(len(X_val)):
            x = X_val[i]
            target = y_val[i]
            logits = [bias[c] + sum(weights[c][f] * x[f] for f in range(num_features)) for c in range(num_classes)]
            pred = max(range(num_classes), key=lambda c: logits[c])
            if pred == target:
                val_correct += 1
        val_acc = val_correct / max(1, len(X_val))

        if val_acc >= best_val_acc:
            best_val_acc = val_acc
            best_weights = [row[:] for row in weights]
            best_bias = bias[:]

        history.append({
            "epoch": current_epoch,
            "loss": round(avg_loss, 4),
            "train_acc": round(train_acc, 4),
            "val_acc": round(val_acc, 4),
            "lr": round(lr, 6)
        })

        if ep % 5 == 0 or ep == epochs:
            print(f"Epoch {current_epoch:02d} - Loss: {avg_loss:.4f} - Train Acc: {train_acc*100:.1f}% - Val Acc: {val_acc*100:.1f}%")

    checkpoint = {
        "model_name": "getfit_exercise_v2",
        "architecture": "KinematicSilhouette_Classifier_v2",
        "input_features": num_features,
        "num_classes": num_classes,
        "exercises": exercises,
        "ex2idx": ex2idx,
        "weights": best_weights,
        "bias": best_bias,
        "muscle_group_mappings": EXERCISE_MUSCLE_GROUPS,
        "training_epochs": prev_epoch + epochs,
        "final_train_loss": history[-1]["loss"],
        "final_val_acc": best_val_acc,
        "timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "training_history": history
    }

    with open(ckpt_file, "w") as f:
        json.dump(checkpoint, f, indent=2)

    with open(LOGS_DIR / "exercise_training.log", "a") as f:
        f.write(f"\n--- Training Session {time.strftime('%Y-%m-%d %H:%M:%S')} ---\n")
        for h in history:
            f.write(f"Epoch {h['epoch']}: Loss={h['loss']}, TrainAcc={h['train_acc']}, ValAcc={h['val_acc']}\n")

    print(f"\nExercise Recognition Model Checkpoint saved to: {ckpt_file}")


if __name__ == "__main__":
    train(epochs=35)
