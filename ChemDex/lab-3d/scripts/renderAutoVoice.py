"""Offline build step for the Vietnamese commentary clips. Requires vieneu, imageio-ffmpeg."""
import json
import os
import subprocess
from pathlib import Path

import imageio_ffmpeg
from vieneu import Vieneu

base = Path(__file__).resolve().parents[1]
out = base / 'public' / 'auto-voice'
out.mkdir(parents=True, exist_ok=True)
engine = Vieneu(mode="v3turbo", threads=int(os.getenv('VOICE_THREADS','3')))
voice = engine.get_preset_voice('Thiện Minh')
print('ready', flush=True)
try:
    while True:
        clips = json.loads((base / 'src/vfx/autoplay/voiceLines.json').read_text('utf-8-sig'))
        todo = [(key, text) for key,text in clips.items() if not (out / (key+'.mp3')).exists()]
        if not todo:
            break
        key, text = todo[0]
        audio = engine.infer(text=text, voice=voice, denoise=True, temperature=.62, silence_p=.1)
        path = out / (key+'.wav')
        engine.save(audio, str(path))
        tmp = out / (key+'.tmp.mp3')
        subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), '-loglevel','error','-y','-i',str(path),
            '-af','highpass=f=80,silenceremove=start_periods=1:start_duration=0.03:start_threshold=-52dB:stop_periods=-1:stop_duration=0.55:stop_threshold=-52dB:stop_silence=0.28,loudnorm=I=-17:TP=-2:LRA=8',
            '-ar','48000','-ac','1','-b:a','96k',str(tmp)],check=True)
        tmp.replace(out / (key+'.mp3'))
        path.unlink()
        print(key, round(len(audio)/48000,1), len(todo)-1, flush=True)
finally:
    engine.close()
