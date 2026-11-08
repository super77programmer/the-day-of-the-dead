# Original soundtrack and acoustic violin samples

The six original sixteen-bar compositions are authored as note and chord events in `src/music-scores.mjs`. Courtyard Waltz is in A minor at 92 BPM; the library also includes Marigold Path, After the Candlelight, Moonlit Bell Tower, Whispers in the Marigolds and Lanterns over the City. New synthesized voices provide bells, choral pads and soft brass. A sampled solo violin plays over locally synthesized plucked guitar and a quiet orchestral accompaniment. Its mood is warm, reflective and cinematic. No film tune, soundtrack recording or performance was copied. It is not labeled as traditional Mexican repertoire.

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

Explicit Music or guided-entry consent creates/resumes the AudioContext. Sample buffers are lazy-loaded, decoded once and shared. The finite score uses bounded look-ahead scheduling and reusable guitar buffers. Proximity and panning relate the sound to the courtyard; narration reduces its gain, and cemetery/ending scenes use a quieter bed. Reading and modal details pause scheduling and suspend the context, except when a visitor explicitly chooses a piece from the listening room. Hidden pages always pause scheduling. Disable, failed loads and disposal prevent late asynchronous playback.

Playback state and cancellation are verified by unit tests and browser checks. Full subjective listening review was unavailable in the automation surface and is not claimed.


## Expanded original listening room

The original waltz is now **Courtyard Waltz**. Two further original sixteen-bar compositions are **Marigold Path** (108 BPM, C-major harmony) and **After the Candlelight** (68 BPM, D-minor harmony). They use the same cached CC0 violin samples, synthesized guitar and soft strings. Track changes cancel the previous look-ahead queue before scheduling the new score. The pieces are project compositions, not transcriptions or claims of traditional repertoire.

The listening room links to searches for *La Llorona*, *La Bruja* and *La Sandunga*, clearly described as wider Mexican musical traditions. No particular external recording was selected or downloaded. Visitors can optionally supply a public HTTPS YouTube playlist URL; the external iframe is created only on Play and removed on drawer closure, reading navigation, page hiding and page exit. The previously selected Godfather recording remains a secondary option in More.

## Background recording control

The previously selected Godfather recording now uses the same opt-in embedded source as background playback, with no floating video panel or YouTube launch link. More provides a Play/Stop toggle; selecting original music, selecting a library playlist, reading navigation, page hiding and page exit release the recording iframe. The external stream is not downloaded or bundled. `scripts/verify-background-recording.mjs` checks the UI and lifecycle with a mocked provider response; actual third-party availability is not established by that test.
