#!/usr/bin/env python3
"""One film into the files a page needs. The colour of the ground stays exactly the colour of the page.

    python3 _tools/pack_video.py <folder with 0000.jpg ... | film.mp4> <name> --h 1200,800 [--fps 30] [--crf 0] [--sound] [--only av1,hevc,h264]

Writes assets/film/<name>-<height>.av1.mp4   smallest: Chrome, Edge, Firefox, new Apple devices (8 bit: Chrome shows 10 bit two steps too dark)
       assets/film/<name>-<height>.hevc.mp4  10 bit: every Safari
       assets/film/<name>-<height>.mp4       H.264, for everything else
All are labelled as sRGB. Measured in Chrome and WebKit: with the usual label (BT.709) the picture is shown lighter, and the ground no longer meets the page.
--crf shifts the quality of all three (+2 = smaller, -2 = better). --fast: for long films, about ten times faster, files 5 to 10 % larger. Needs ffmpeg with svt-av1, x265 and x264."""
import argparse, subprocess
from pathlib import Path
OUT = Path(__file__).resolve().parent.parent / 'assets/film'; OUT.mkdir(parents=True, exist_ok=True)
a = argparse.ArgumentParser(); a.add_argument('src', type=Path); a.add_argument('name'); a.add_argument('--h', required=True); a.add_argument('--fps', default='30'); a.add_argument('--crf', type=int, default=0)
a.add_argument('--sound', action='store_true'); a.add_argument('--only', default='av1,hevc,h264'); a.add_argument('--fast', action='store_true'); a = a.parse_args()
if a.src.is_dir():
    ext = sorted(a.src.glob('[0-9][0-9][0-9][0-9].*'))[0].suffix; inp = ['-framerate', a.fps, '-i', str(a.src / f'%04d{ext}')]
else: inp = ['-i', str(a.src)]
full = a.src.is_dir()                                          # pictures are full range sRGB, films are already video
LABEL = 'setparams=range=tv:color_primaries=bt709:color_trc=iec61966-2-1:colorspace=bt709'
SOUND = ['-c:a', 'aac_at', '-b:a', '160k', '-ar', '48000'] if a.sound else ['-an']      # Apple's encoder: ffmpeg's own lifts the peaks by up to 2 dB
KIND = {
    'av1': ('.av1.mp4', 'yuv420p', ['-c:v', 'libsvtav1', '-preset', '6' if a.fast else '3', '-crf', str(37 + a.crf), '-g', '150', '-svtav1-params', 'tune=0:enable-qm=1']),
    'hevc': ('.hevc.mp4', 'yuv420p10le', ['-c:v', 'libx265', '-preset', 'fast' if a.fast else 'slow', '-crf', str(26 + a.crf), '-tag:v', 'hvc1', '-x265-params', 'log-level=error:aq-mode=3:keyint=150']),
    'h264': ('.mp4', 'yuv420p', ['-c:v', 'libx264', '-preset', 'medium' if a.fast else 'veryslow', '-crf', str(24 + a.crf), '-tune', 'animation', '-g', '150']),
}
for h in map(int, a.h.split(',')):
    for k in a.only.split(','):
        end, pix, enc = KIND[k]; f = OUT / f'{a.name}-{h}{end}'
        rng = ':in_range=full:out_range=tv:out_color_matrix=bt709' if full else ''
        vf = f'scale=-2:{h}:flags=lanczos+accurate_rnd+full_chroma_int+full_chroma_inp:sws_dither=none{rng},format={pix},{LABEL}'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', *inp, '-vf', vf, *enc, *SOUND, '-movflags', '+faststart', '-map_metadata', '-1', str(f)], check=True, stderr=subprocess.DEVNULL if k == 'av1' else None)
        print(f'{f.name:28} {f.stat().st_size / 1024:.0f} KB', flush=True)
