"""Cut the person out of a few frames of a reel and write a mask for drawing behind them.

usage: matte.py <video> <model.onnx> <out.png> <t> [<t> ...]
writes: a frame-sized PNG, opaque where the background is and clear wherever the
person is in any of the sampled frames, so a layer masked with it passes behind them;
and <out.png>.json with {"d": an SVG path tracing the person's outline from one side
over the head to the other, leaving out where the body meets the picture's edge}.
"""
import json
import subprocess
import sys

import cv2
import numpy as np

video, model, out, times = sys.argv[1], sys.argv[2], sys.argv[3], [float(t) for t in sys.argv[4:]]
net = cv2.dnn.readNet(model)  # MODNet portrait matting: 1x3xHxW in [-1, 1] -> 1x1xHxW alpha
person = None
for t in times:
    probe = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", video], capture_output=True, text=True, check=True)
    w, h = map(int, probe.stdout.strip().split(","))
    raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{t:.3f}", "-i", video, "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True, check=True).stdout
    frame = np.frombuffer(raw, np.uint8).reshape(h, w, 3)
    x = cv2.resize(frame, (512, int(round(512 * h / w / 32)) * 32)).astype(np.float32) / 255
    net.setInput(((x - 0.5) / 0.5).transpose(2, 0, 1)[None])
    alpha = cv2.resize(net.forward()[0, 0], (w, h))
    person = alpha if person is None else np.maximum(person, alpha)
# Grow the cut-out a little and soften its edge, so nothing peeks through at the hairline.
person = cv2.GaussianBlur(cv2.dilate(np.clip(person, 0, 1), np.ones((9, 9), np.uint8)), (0, 0), 3)
# The outline: the largest contour, minus its run along the bottom where the body is cut off by the picture.
solid = (person > 0.5).astype(np.uint8)
contours, _ = cv2.findContours(solid, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
d = ""
if contours:
    c = cv2.approxPolyDP(max(contours, key=cv2.contourArea), 2.5, False)[:, 0, :]
    floor = c[:, 1].max() - 8
    keep = c[:, 1] < floor
    if keep.any() and not keep.all():
        start = int(np.argmin(keep))  # a dropped point: begin just after a bottom run, so the kept run is contiguous
        c, keep = np.roll(c, -start, 0), np.roll(keep, -start)
    runs, cur = [], []
    for p, k in zip(c, keep):
        if k:
            cur.append(p)
        elif cur:
            runs.append(cur)
            cur = []
    if cur:
        runs.append(cur)
    if runs:
        run = max(runs, key=len)
        d = "M" + " L".join(f"{int(x)} {int(y)}" for x, y in run)
with open(out + ".json", "w") as f:
    json.dump({"d": d}, f)
mask = np.zeros((*person.shape, 4), np.uint8)
mask[..., :3] = 255
mask[..., 3] = ((1 - person) * 255).astype(np.uint8)
cv2.imwrite(out, mask)
