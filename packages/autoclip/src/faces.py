"""Sample frames from a video window and print the faces in each as JSON.

usage: faces.py <video> <start> <end> <fps> <model.onnx> [<sface.onnx>]
prints: [{"t": seconds-from-start, "faces": [[cx, cy, w, h, score, *embedding], ...]}, ...]
Coordinates are fractions of the frame, so the caller never needs its size. With
the SFace model, each face also carries a 128-number identity embedding (unit
length), so the same person can be recognised across shots.
"""
import json
import subprocess
import sys

import cv2
import numpy as np

W, H = 960, 540  # 16:9 sample size; faces only need to be found, not measured to the pixel

video, start, end, fps, model = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), float(sys.argv[4]), sys.argv[5]
recognizer = cv2.FaceRecognizerSF.create(sys.argv[6], "") if len(sys.argv) > 6 else None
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
    faces = []
    for f in [] if found is None else found:
        x, y, w, h = f[:4].tolist()
        face = [round((x + w / 2) / W, 4), round((y + h / 2) / H, 4), round(w / W, 4), round(h / H, 4), round(float(f[-1]), 3)]
        if recognizer is not None:
            e = recognizer.feature(recognizer.alignCrop(frame, f)).flatten()
            face += [round(float(v), 3) for v in e / (np.linalg.norm(e) or 1)]
        faces.append(face)
    samples.append({"t": round(n / fps, 3), "faces": faces})
    n += 1
if ff.wait() != 0:
    sys.exit("ffmpeg failed reading " + video)
json.dump(samples, sys.stdout)
