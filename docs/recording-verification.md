# Recording verification — school project build

**Status: blocked pending a real-device test.** The current sandbox has no installed desktop browser or GPU. In headless Chromium with SwiftShader, both gameplay and Studio produced zero-byte MediaRecorder chunks, despite visible 3D renders and a working standalone 2D canvas recorder. One 14-second test copied only 3–4 live 3D frames; a video-only test also returned zero-byte chunks. In a separate synthetic test of the new capture surface, a moving 2D source plus a test tone produced a 92 KB VP8/Opus file with 83 decoded video frames, changing sampled frame hashes and audible-level audio. That validates only the isolated capture mechanism, not the real 3D gameplay or Studio exports. The previous four-frame Studio result likewise must not be treated as a successful motion test.

## Reproduce on a real device

1. On the PR branch, run `npm ci` and `npm run build && npm run preview -- --host 0.0.0.0`. Open the displayed URL in an up-to-date desktop Chrome or Edge with hardware acceleration enabled. Keep the tab visible and allow downloads. Turn on device audio; select Low quality if rendering is slow. Do not use a private tab if it blocks downloads.
2. Open `/?mode=adventure&quality=low`, enter Night of Memories, dismiss the welcome/cutscene and turn the game score on. Press **F8**. Walk and turn continuously for at least 15 seconds, then press **F8** again. Confirm that a file downloads and there is no error or low-frame-rate warning. Play it from beginning to end, including the middle: the camera/character should visibly move throughout and the game music should be audible. The capture includes the 3D canvas and game synthesizer, not browser UI, microphone, or necessarily other site audio.
3. Press **F9** to open Studio; ensure **Score** is on. Select a moving shot, press **F8** or **Record Video + Audio**, replay the shot with **R** (or use its camera controls), record at least 15 seconds, and stop with **F8**. Download and play the full file. Confirm continuous movement, audible score and proper duration; check the middle, not just the first and last frames. A nonempty file or an audio track alone does not prove this.
4. Repeat briefly with score disabled, with a stationary shot, and by hiding the tab during recording. A stationary shot should retain duration; hiding the tab should stop and save the partial clip with an explanation. Start a new recording after the first finishes to check cleanup. If audio is unavailable the UI must say video-only; if capture fails it must not claim success.
5. If FFmpeg is available, inspect each downloaded file (replace the path):

   ```sh
   ffprobe -v error -count_frames -show_entries format=duration,size:stream=codec_type,codec_name,nb_read_frames,avg_frame_rate -of json clip.webm
   ffmpeg -i clip.webm -vn -af volumedetect -f null - 2>&1 | grep -E 'mean_volume|max_volume'
   ffmpeg -i clip.webm -an -vf fps=1 -f framemd5 -
   ```

   Check that duration and video frame count are plausible for the capture, audio is present and audibly non-silent when enabled, and sampled frame hashes change during intentional movement. These commands complement, not replace, watching and listening; compression, duplicate frames, and quiet portions can affect the numbers. MP4 exports can be inspected in the same way.
6. Record the browser/OS, graphics device, recording duration, both file sizes, video frame counts, audio level and observed motion/audio results in PR #38. Keep the PR blocked if either export is empty, unplayable, mostly frozen, silent with score enabled, or cannot be tested. Do not merge or deploy until resolved.

## Maths rally recording (the Task Sheet 2 game)

The maths game is now the 3D rally **The Night the Bridge Forgot**. It uses the same six Task Sheet 2 functions, so the evidence it must produce is unchanged; only the capture steps are new.

1. Open **Academic Journey → Mathematics → Driving Maths Game**. On the current maths build the rally page answers at `/maths-rally.html`; the integrator build links the same game from its menu as `/mathsdrive.html`. Record the URL the site actually serves and note it with the clip — the path is the one thing still in flux between branches.
2. Before recording, drive one span without recording to confirm the controls: **W / ↑** accelerate, **S / ↓** brake or reverse, **A D / ← →** steer, **P** pause. The rally also has on-screen arrows for touch.
3. Record one full run in one take. A complete clip must show, in order: the start gate at `x = 0`, the six spans (`SPAN n / 6`), each numbered domain gate, the parked function-value checkpoint (`You parked at x = … What is fₙ(x)?`), each domain checkpoint, all five join checks at **(4, 2), (8, 2), (12, 1), (16, 1), (20, 2)**, the final cross-check lap, and the victory card with the final coordinate **(24, 2)**.
4. Check the recording, not just the screen: the speed readout and progress bar must move, the notebook must fill, and the objective text must change per checkpoint. A clip that only shows the victory card, or that is cut between spans, is not evidence of the drive.
5. If a checkpoint is answered incorrectly, the rally gives a hint and another try. That is expected; edit the retry out of the submitted clip and keep the run otherwise uncut.
6. Record it **after** every other clip, so a failed take never risks the student footage.

**Not verified here:** this sandbox has no GPU or browser, so the rally page has not been run or captured by this lane. The rally source itself (`src/mathsrally/`, `maths-rally.html`) is on `arena/53459807-the-day-of-the-dead` and is not yet part of the integrator build this document ships with.
