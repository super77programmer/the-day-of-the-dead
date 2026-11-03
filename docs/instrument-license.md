# Original courtyard score and acoustic violin samples

The music is an original sixteen-bar A-minor waltz at 92 beats per minute, authored as note and chord events in `src/city-audio.ts`. A sampled solo violin plays over locally synthesized plucked guitar and a quiet orchestral accompaniment. Its mood is warm, reflective and cinematic. No film tune, soundtrack recording or performance was copied. It is not labeled as traditional Mexican repertoire.

## Sample source

The three shipped notes come from [Versilian Studios Chamber Orchestra 2 Community Edition](https://github.com/sgossner/VSCO-2-CE). Its [repository license](https://github.com/sgossner/VSCO-2-CE/blob/master/LICENSE) dedicates the samples under CC0 1.0. A complete copy ships at `public/audio/instruments/LICENSE-VSCO-CC0.txt`.

The project credits Sam Gossner and Simon Dalzell for recording, and Elan Hickler / Soundemote for sample cutting.

| Shipped file | Original file under `Strings/Solo Violin/Arco Vib/` | Output |
| --- | --- | --- |
| `violin-a4.wav` | `LLVln_ArcoVib_A4_p.wav` | 3.5 s, 22,050 Hz, mono PCM16 |
| `violin-c5.wav` | `LLVln_ArcoVib_C5_p.wav` | 3.5 s, 22,050 Hz, mono PCM16 |
| `violin-e5.wav` | `LLVln_ArcoVib_E5_p.wav` | 3.5 s, 22,050 Hz, mono PCM16 |

Source downloads use those exact raw GitHub paths on `master`. Preparation downmixes channels, uses polyphase resampling to 22,050 Hz, keeps the first 3.5 seconds and normalizes the peak to 0.86. Each output is 154,394 bytes; all three total 463,182 bytes. Original downloads remain locally outside the distributed source.

## Runtime

Explicit Music or guided-entry consent creates/resumes the AudioContext. Sample buffers are lazy-loaded, decoded once and shared. The finite score uses bounded look-ahead scheduling and reusable guitar buffers. Proximity and panning relate the sound to the courtyard; narration reduces its gain, and cemetery/ending scenes use a quieter bed. Reading, modal details and hidden pages pause scheduling and suspend the context. Disable, failed loads and disposal prevent late asynchronous playback.

Playback state and cancellation are verified by unit tests and browser checks. Full subjective listening review was unavailable in the automation surface and is not claimed.
