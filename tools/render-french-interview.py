"""Render the classroom French interview using the original plaza art and Piper voices."""
import argparse
import io
import json
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
import wave

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from piper import PiperVoice

ROOT = Path(__file__).resolve().parents[1]
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
FPS = 24
RATE = 44100

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("reference", help="Previous classroom interview, used for its illustrated set")
parser.add_argument("voice_dir", type=Path, help="Folder containing the French SIWIS and Gilles Piper models")
args = parser.parse_args()

turns = json.loads((ROOT / "src/language-interviews.json").read_text())["fr"]["turns"]
output_dir = ROOT / "public/project/interviews"
voices = {
    "reporter": PiperVoice.load(args.voice_dir / "fr-siwis-medium.onnx"),
    "tourist": PiperVoice.load(args.voice_dir / "fr-gilles-low.onnx"),
}


def media(*args, **options):
    return subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", *args], check=True, **options)


def stamp(seconds, sep="."):
    ms = round(seconds * 1000)
    return f"{ms // 3600000:02}:{ms // 60000 % 60:02}:{ms // 1000 % 60:02}{sep}{ms % 1000:03}"


frame = media("-ss", "16", "-i", args.reference, "-frames:v", "1", "-f", "image2pipe", "-vcodec", "png", "-", stdout=subprocess.PIPE).stdout
set_image = Image.open(io.BytesIO(frame)).convert("RGB")
width, height = set_image.size
set_draw = ImageDraw.Draw(set_image)
set_draw.rectangle((0, 401, width, height), fill="#141323")
set_draw.line((0, 401, width, 401), fill="#ba884e", width=2)
small = ImageFont.truetype(FONT, 19)
set_draw.text((width/2, 521), "PATHS OF REMEMBRANCE  /  ÉDITION SCOLAIRE", fill="#d7b687", font=small, anchor="ms")
name_face = ImageFont.truetype(FONT, 23)

with TemporaryDirectory() as folder:
    folder = Path(folder)
    chunks = [np.zeros(round(.32 * RATE), dtype="<i2")]
    timings = []
    cursor = len(chunks[0])
    for i, turn in enumerate(turns):
        audio = folder / f"take-{i}.wav"
        with wave.open(str(audio), "wb") as stream:
            voices[turn["role"]].synthesize_wav(turn["text"], stream)
        normalized = media("-i", str(audio), "-af", "loudnorm=I=-17:TP=-2:LRA=7", "-ac", "1", "-ar", str(RATE), "-f", "s16le", "-", stdout=subprocess.PIPE).stdout
        samples = np.frombuffer(normalized, dtype="<i2")
        voiced = np.flatnonzero(abs(samples.astype(np.int32)) > 90)
        if not voiced.size:
            raise ValueError(f"Speech missing in turn {i+1}")
        samples = samples[max(0,voiced[0]-1400):min(len(samples),voiced[-1]+1901)]
        timings.append((cursor/RATE, (cursor+len(samples))/RATE, turn))
        cursor += len(samples)+round(.24*RATE)
        chunks.extend((samples,np.zeros(round(.24*RATE), dtype="<i2")))
    chunks.append(np.zeros(round(.65*RATE), dtype="<i2"))
    pcm = np.concatenate(chunks)
    audio_path = folder / "dialogue.wav"
    with wave.open(str(audio_path), "wb") as stream:
        stream.setparams((1, 2, RATE, len(pcm), "NONE", "not compressed"))
        stream.writeframes(pcm.tobytes())
    caption_rows = []
    for start,end,turn in timings:
        if len(turn["text"])>105:
            sentences = turn["text"].split(". ", 1)
            samples = pcm[int(start*RATE):int(end*RATE)].astype(np.float64)
            estimate = len(samples) * (len(sentences[0])+1) / len(turn["text"])
            # Choose a real low-energy interval near the break between sentences.
            win=int(.090*RATE)
            first=max(win,round(estimate-.60*RATE))
            last=min(len(samples)-win,round(estimate+.60*RATE))
            cut=min(range(first,last,max(1,win//8)), key=lambda x: np.mean(samples[x-win//2:x+win//2]**2))
            middle=start+cut/RATE
            caption_rows.extend(((start,middle,sentences[0]+"."),(middle,end,sentences[1])))
        else:
            caption_rows.append((start,end,turn["text"]))
    srt=folder/"fr.srt"
    srt.write_text("\n\n".join(f"{i}\n{stamp(start,',')} --> {stamp(end,',')}\n{line}" for i,(start,end,line) in enumerate(caption_rows,1))+"\n")
    staged=folder/"fr.mp4"
    command = [
        "ffmpeg","-hide_banner","-loglevel","error","-y",
        "-f","rawvideo","-pix_fmt","rgb24","-s",f"{width}x{height}","-r",str(FPS),"-i","-",
        "-i",str(audio_path),"-i",str(srt),"-map","0:v","-map","1:a","-map","2:s",
        "-c:v","libx264","-preset","fast","-crf","19","-threads","2","-pix_fmt","yuv420p",
        "-c:a","aac","-b:a","128k","-c:s","mov_text","-metadata:s:s:0","language=fra","-disposition:s:0","0",
        "-movflags","+faststart",str(staged),
    ]
    process = subprocess.Popen(command, stdin=subprocess.PIPE)
    for i in range((len(pcm)*FPS+RATE-1)//RATE):
        time=i/FPS
        viewport=set_image.copy()
        draw=ImageDraw.Draw(viewport)
        active=next((turn for start,end,turn in timings if start<=time<end),None)
        for role,x,y,skin in [("reporter",282,238,"#b7805c"),("tourist",670,239,"#cb926b")]:
            draw.rounded_rectangle((x-11,y-4,x+11,y+7),radius=3,fill=skin)
            if active and active["role"]==role:
                sample=int(time*RATE)
                sample_window=pcm[sample:sample+RATE//FPS].astype(np.float64)
                energy=np.sqrt(np.mean(sample_window**2)) if len(sample_window) else 0
                h=1+min(7,round(energy/720))
                draw.ellipse((x-5,y+1-h//2,x+5,y+1+h//2),fill="#57352e")
            else:
                draw.line((x-4,y+2,x+4,y+2),fill="#613b34",width=2)
        for role,x,name in [("reporter",274,"Camille · Journaliste"),("tourist",665,"Alex · Touriste")]:
            speaking=bool(active and active["role"]==role)
            draw.rounded_rectangle((x-122,128,x+122,169),radius=12,fill="#263750" if speaking else "#231f35",outline="#efb867" if speaking else "#554a5e",width=2)
            draw.text((x,148),name,fill="#ffeece",font=name_face,anchor="mm")
        process.stdin.write(viewport.tobytes())
    process.stdin.close()
    if process.wait():
        raise RuntimeError("The final MP4 encoding failed.")
    (output_dir/"fr.vtt").write_text("WEBVTT\n\n"+"\n\n".join(f"{stamp(start)} --> {stamp(end)}\n{line}" for start,end,line in caption_rows)+"\n")
    (output_dir/"fr.mp4").write_bytes(staged.read_bytes())
    print(f"Finished {len(timings)} spoken turns and {len(caption_rows)} caption cues in {len(pcm)/RATE:.2f} seconds.")
