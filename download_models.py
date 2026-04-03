"""
SHEildAI — openWakeWord Model Downloader
=========================================
Run this script ONCE to download the 3 ONNX model files needed for Phase 1.

Pipeline:
  1. melspectrogram.onnx   — raw audio → mel features
  2. embedding_model.onnx  — mel features → 96-dim speech embeddings
  3. wakeword_model.onnx   — embeddings → keyword confidence (copied from chosen wake word)

Requirements:
    pip install openwakeword

Usage:
    python download_models.py
"""

import os
import shutil

ASSETS_DIR = os.path.join("android", "app", "src", "main", "assets")
os.makedirs(ASSETS_DIR, exist_ok=True)

try:
    import openwakeword
    from openwakeword.utils import download_models

    print("=" * 60)
    print("  SHEildAI: Downloading openWakeWord models")
    print("=" * 60)

    # Download all pre-trained models (includes mel + embedding + keyword models)
    print("\n[1/3] Downloading openWakeWord pre-trained models...")
    download_models()
    print("✅ All models downloaded.\n")

    model_dir = os.path.join(os.path.dirname(openwakeword.__file__), "resources", "models")
    print(f"     Model source dir: {model_dir}")
    print(f"     Available files: {os.listdir(model_dir)}\n")

    # ─── Copy mel spectrogram model ───────────────────────────────────────────
    mel_src = os.path.join(model_dir, "melspectrogram.onnx")
    mel_dst = os.path.join(ASSETS_DIR, "melspectrogram.onnx")
    if os.path.exists(mel_src):
        shutil.copy2(mel_src, mel_dst)
        print(f"[2a] ✅ melspectrogram.onnx → assets/ ({os.path.getsize(mel_dst):,} bytes)")
    else:
        print("[2a] ❌ melspectrogram.onnx not found!")

    # ─── Copy embedding model ─────────────────────────────────────────────────
    emb_src = os.path.join(model_dir, "embedding_model.onnx")
    emb_dst = os.path.join(ASSETS_DIR, "embedding_model.onnx")
    if os.path.exists(emb_src):
        shutil.copy2(emb_src, emb_dst)
        print(f"[2b] ✅ embedding_model.onnx → assets/ ({os.path.getsize(emb_dst):,} bytes)")
    else:
        print("[2b] ❌ embedding_model.onnx not found!")

    # ─── Choose and copy keyword model ───────────────────────────────────────
    print("\n[3]  Selecting keyword model...")
    
    # Priority list of wake word models to use (best to worst).
    # We'll use hey_jarvis as it's reliable for testing. Swap for custom "Hey Nova" model later.
    candidates = [
        "hey_jarvis_v0.1.onnx",  # "Hey Jarvis" — best for initial testing
        "alexa_v0.1.onnx",
        "hey_mycroft_v0.1.onnx",
    ]

    keyword_src = None
    for c in candidates:
        path = os.path.join(model_dir, c)
        if os.path.exists(path):
            keyword_src = path
            keyword_name = c
            break

    # If none of the named candidates, take the first .onnx that isn't a feature model
    if keyword_src is None:
        feature_models = {"melspectrogram.onnx", "embedding_model.onnx",
                          "melspectrogram.tflite", "embedding_model.tflite"}
        for f in sorted(os.listdir(model_dir)):
            if f.endswith(".onnx") and f not in feature_models:
                keyword_src = os.path.join(model_dir, f)
                keyword_name = f
                break

    if keyword_src:
        kw_dst = os.path.join(ASSETS_DIR, "wakeword_model.onnx")
        shutil.copy2(keyword_src, kw_dst)
        print(f"     ✅ {keyword_name} → assets/wakeword_model.onnx ({os.path.getsize(kw_dst):,} bytes)")
    else:
        print("     ❌ No wake word model found!")

    print("\n" + "=" * 60)
    print("  Assets folder contents:")
    for f in os.listdir(ASSETS_DIR):
        size = os.path.getsize(os.path.join(ASSETS_DIR, f))
        print(f"    {f:40s} {size:>10,} bytes")
    print("=" * 60)
    print("\n✅ Done! You can now run: npx react-native run-android")
    print("\n   The app will listen for the wake word. For testing,")
    print(f"   say: \"{keyword_name.split('_v')[0].replace('_', ' ').title()}\"")

except ImportError:
    print("❌ openwakeword is not installed.")
    print("   Please run:  pip install openwakeword")
    print("   Then re-run: python download_models.py")
except Exception as e:
    print(f"❌ Error: {e}")
    import traceback
    traceback.print_exc()
