# Kanino mo ibebenta?

A farmer in Bayambang has 80 kg of dry palay to sell. This 60-second Farmbook ad follows one offer from the farmer’s post to a transporter’s pickup agreement. The landscape and portrait cuts use the same recorded actions, Taglish narration and music.

| Time | What happens in the ad |
| --- | --- |
| 0–5 seconds | The farmer has 80 kg of dry palay. Who will buy it? |
| 5–19 seconds | The farmer enters ₱24/kg, adds a harvest photo, checks the details and publishes. |
| 19–30 seconds | A tap opens the PSA comparison. In October 2026, the Pangasinan average for this grade was ₱24.72/kg. The offer is ₱0.72/kg lower. |
| 30–44 seconds | The transporter selects the Transporter role and asks about tomorrow. The farmer replies with 8 a.m. in Bayambang. The transporter taps Deal. |
| 44–53 seconds | Retail Place shows ube jam by the jar. The role switcher also puts buyers, equipment and input sellers, and investors in view. |
| 53–60 seconds | Scan the QR code to use Farmbook in a browser or get the Android pilot. |

Four 780 × 1440 screen recordings in `public/demo/` make up 48 seconds of the ad. They show the working Farmbook app with a grower and transporter in separate local Firebase test sessions. Camera crops and callouts are arranged for each orientation. The opening photograph illustrates the harvest. The dated farmgate figure comes from an official PSA table. [PSA cereals farmgate prices](https://openstat.psa.gov.ph/PXWeb/pxweb/en/DB/DB__2M__NFG/0032M4AFN01.px/)

## Edit and render

Run `npm ci` and `npm run studio` in this directory. Choose **FarmbookFeaturesLandscape** or **FarmbookFeaturesPortrait**. To export both full-HD H.264/AAC masters, install FFmpeg and run `npm run render:features`. The output lands in `../public-media/`. Use `render:features:landscape` or `render:features:portrait` for one orientation. The main edit is in `src/features.tsx` and scene timings are in `src/feature-timing.json`. Both 1080p MP4s include the two subtitle tracks.

The two subtitle tracks are the original Taglish (`farmbook-features-fil.vtt`) and an English translation (`farmbook-features.vtt`). Both follow the same spoken cues. The music is the original Farmbook plucked-string score.

## Narration and credits

The narrator is a synthetic Philippine voice. The audio was generated locally on Apple Silicon using VoxCPM2, the QnVoice synthetic Filipino voice reference, and the Farmbook script in `scripts/narrate-demo.py`. The QnVoice reference and generated speech are available for commercial use under its published terms. The weights and synthetic reference stay on the production computer. [Voice source and permissions](https://huggingface.co/CholoAsis/qnvoice-filipino-voxcpm2-gguf) · [MLX VoxCPM2 model](https://huggingface.co/mlx-community/VoxCPM2-8bit)

Asis, O. P. (2026). *Offline Filipino Speech on iOS with Quantized VoxCPM2*. Zenodo. [Read the preprint](https://doi.org/10.5281/zenodo.24022272)

To regenerate narration and subtitle files, install Python, `mlx-audio==0.6.9`, `soundfile`, and FFmpeg. Download the MLX 8-bit model and the QnVoice `voice-reference.wav` linked above, then run this command in the ad directory with their local paths.

```sh
python scripts/narrate-demo.py --model /path/to/VoxCPM2-8bit --reference /path/to/voice-reference.wav
```
