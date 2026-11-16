"""Sample frames from a video window and print the faces in each as JSON.

usage: faces.py <video> <start> <end> <fps> <model.onnx>
prints: [{"t": seconds-from-start, "faces": [[cx, cy, w, h, score], ...]}, ...]
Coordinates are fractions of the frame, so the caller never needs its size.
"""
import json
import subprocess
import sys

import cv2
import numpy as np

W, H = 960, 540  # 16:9 sample size; faces only need to be found, not measured to the pixel

video, start, end, fps, model = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), float(sys.argv[4]), sys.argv[5]
ff = subprocess.Popen(
    ["ffmpeg", "-v", "error", "-ss", f"{start:.3f}", "-to", f"{end:.3f}", "-i", video,
     "-vf", f"fps={fps},scale={W}:{H}", "-f", "rawvideo", "-pix_fmt", "bgr24", "-"],
    stdout=subprocess.PIPE,
)
detector = cv2.FaceDetectorYN.create(model, "", (W, H), score_threshold=0.7)
samples, n = [], 0
while True:
    buf = ff.stdout.read(W * H * 3)
    if len(buf) < W * H * 3:
        break
    frame = np.frombuffer(buf, np.uint8).reshape(H, W, 3)
    _, found = detector.detect(frame)
    faces = [] if found is None else [
        [round((x + w / 2) / W, 4), round((y + h / 2) / H, 4), round(w / W, 4), round(h / H, 4), round(float(s), 3)]
        for x, y, w, h, s in (f[:4].tolist() + [f[-1]] for f in found)
    ]
    samples.append({"t": round(n / fps, 3), "faces": faces})
    n += 1
if ff.wait() != 0:
    sys.exit("ffmpeg failed reading " + video)
json.dump(samples, sys.stdout)
