"""Render Farmbook’s Taglish narration and two timed subtitle tracks on Apple Silicon.

The caller supplies a local VoxCPM2 model and the licensed synthetic QnVoice
Filipino reference. The renderer uses mlx-audio 0.6.9, soundfile and FFmpeg.
"""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import subprocess
import tempfile

import mlx.core as mx
from mlx_audio.tts.utils import load
import numpy as np
import soundfile as sf


ROOT = Path(__file__).resolve().parents[1]
RATE = 48000
# Start, end limit, spoken text, Taglish captions, English translation.
LINES = [
    (.26, 4.83, "May walumpung kilo kang palay. Kanino mo ibebenta?",
     "May 80 kilo kang palay. Kanino mo ibebenta?", "You have 80 kilos of palay. Who will you sell it to?"),
    (5.25, 8.40, "Sa Farmbook, tap mo ang Sell my harvest.",
     "Sa Farmbook, tap mo ang Sell my harvest.", "In Farmbook, tap Sell my harvest."),
    (8.55, 13.05, "Bente-kuwatro pesos ang kilo. Sa Bayambang ang pickup.",
     "₱24 ang kilo. Sa Bayambang ang pickup.", "₱24 per kilo. Pickup is in Bayambang."),
    (13.26, 18.74, "Lagyan ng litrato. Tingnan ang detalye, tapos i-post.",
     "Lagyan ng litrato. Tingnan ang detalye, tapos i-post.", "Add a photo. Check the details, then post."),
    (19.14, 23.39, "Tingnan ang P S A. Pangasinan, October twenty twenty-six.",
     "Tingnan ang PSA. Pangasinan, October 2026.", "Check the PSA figures for Pangasinan, October 2026."),
    (23.50, 27.16, "Twenty-four pesos at seventy-two centavos ang kilo.",
     "₱24.72 ang kilo.", "The farmgate price was ₱24.72 per kilo."),
    (27.28, 29.90, "Mas mababa ng seventy-two centavos ang alok mo.",
     "Mas mababa ng ₱0.72 ang alok mo.", "Your offer is ₱0.72 lower."),
    (30.23, 33.32, "May buyer na. Sa chat, kayo ang magkausap.",
     "May buyer na. Sa chat, kayo ang magkausap.", "A buyer found the post. Now you can talk directly."),
    (33.61, 36.92, "Bukas po, puwede?",
     "Bukas po, puwede?", "Would tomorrow work?"),
    (37.49, 40.84, "Oo, alas otso sa Bayambang. Kita tayo!",
     "Oo, alas otso sa Bayambang. Kita tayo!", "Yes, 8 a.m. in Bayambang. See you there!"),
    (41.20, 43.75, "Deal. May oras na ng pickup.",
     "Deal. May oras na ng pickup.", "Deal. Pickup time is set."),
    (44.29, 47.93, "Tingi lang? May ube jam sa Retail Place.",
     "Tingi lang? May ube jam sa Retail Place.", "Just buying one jar? Find ube jam in Retail Place."),
    (48.06, 52.83, "May puwesto rin ang nagbebenta ng gamit at ang gustong mamuhunan.",
     "May puwesto rin ang nagbebenta ng gamit at ang gustong mamuhunan.",
     "Equipment sellers and people looking to invest can join, too."),
    (53.41, 56.72, "I-scan ang code para buksan ang Farmbook.",
     "I-scan ang code para buksan ang Farmbook.", "Scan the code to open Farmbook."),
    (57.02, 59.65, "Puwede sa browser o sa Android.",
     "Puwede sa browser o sa Android.", "Use it in your browser or on Android."),
]


def timestamp(ms):
    secs, millis = divmod(ms, 1000)
    minutes, secs = divmod(secs, 60)
    return f"00:{minutes:02d}:{secs:02d}.{millis:03d}"


def compose(model, reference, work):
    master = np.zeros(60 * RATE, dtype=np.float32)
    captions = {"fil": [], "en": []}
    for index, (start, stop, script, original, english) in enumerate(LINES):
        seed = 98000 + index
        key = sha256(f"{script}-{seed}".encode()).hexdigest()[:10]
        wav = work / f"line-{index:02d}-{key}.wav"
        if not wav.exists():
            mx.random.seed(seed)
            result = next(model.generate(text=script, ref_audio=reference, inference_timesteps=10,
                                         max_tokens=180, cfg_value=2.0, verbose=False))
            sf.write(wav, np.asarray(result.audio).reshape(-1), result.sample_rate, subtype="FLOAT")
        audio, rate = sf.read(wav, dtype="float32")
        if rate != RATE or not len(audio):
            raise ValueError(f"Invalid audio for line {index}")
        # Leave natural between-word pauses untouched. Trim only the render lead/tail.
        audible = np.flatnonzero(np.abs(audio) > np.max(np.abs(audio)) * .015)
        if not len(audible):
            raise ValueError(f"Silent line {index}")
        audio = audio[max(0, audible[0]-int(.045*RATE)):audible[-1]+int(.105*RATE)]
        duration = len(audio) / RATE
        speed = max(1.0, duration / (stop-start-.025))
        if speed > 1.16:
            raise ValueError(f"Shorten or retake line {index}: {duration:.2f}s into {stop-start:.2f}s")
        if speed > 1:
            adjusted = subprocess.run(
                ["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(RATE), "-ac", "1", "-i", "pipe:0",
                 "-af", f"atempo={speed:.5f}", "-f", "f32le", "pipe:1"],
                input=audio.astype("<f4").tobytes(), stdout=subprocess.PIPE, check=True).stdout
            audio = np.frombuffer(adjusted, dtype="<f4")
        end = start + len(audio) / RATE
        if end > stop:
            raise ValueError(f"Line {index} overlaps the next action")
        offset = round(start * RATE)
        master[offset:offset + len(audio)] = audio
        for language, text in (("fil", original), ("en", english)):
            captions[language].append({"text": text, "startMs": round(start * 1000),
                                       "endMs": round(end * 1000), "timestampMs": None, "confidence": None})
        print(f"{start:5.2f}–{end:5.2f} / {speed:.2f}x   {original}", flush=True)
    return master, captions


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--model", required=True, help="Local path to mlx-community/VoxCPM2-8bit")
    parser.add_argument("--reference", required=True, help="Local QnVoice synthetic Filipino reference WAV")
    parser.add_argument("--takes", type=Path, help="Reuse recorded takes for editing with the same model and reference")
    args = parser.parse_args()
    model = load(args.model)
    with tempfile.TemporaryDirectory(prefix="farmbook-voice-") as tmp:
        work = Path(tmp)
        takes = args.takes or work
        takes.mkdir(exist_ok=True, parents=True)
        master, captions = compose(model, args.reference, takes)
        sf.write(work / "voice.wav", master, RATE, subtype="PCM_24")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(work / "voice.wav"),
                        "-af", "highpass=f=60,loudnorm=I=-17:TP=-3:LRA=6", "-ar", str(RATE),
                        "-ac", "1", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart",
                        str(ROOT / "public/features/voice.m4a")], check=True)
    for language, cues in captions.items():
        # All subtitle exports use the same timing and Remotion Caption schema.
        if args.takes:
            (takes / f"captions-{language}.json").write_text(json.dumps(cues, ensure_ascii=False), encoding="utf-8")
        vtt = "WEBVTT\n\n" + "".join(
            f"{timestamp(cue['startMs'])} --> {timestamp(cue['endMs'])}\n{cue['text']}\n\n" for cue in cues)
        name = "farmbook-features-fil.vtt" if language == "fil" else "farmbook-features.vtt"
        (ROOT.parent / "public-media" / name).write_text(vtt.rstrip() + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
