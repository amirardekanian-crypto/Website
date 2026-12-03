"""Cut an object out of its flat grey studio background, on this PC (no credits, no upload).

  python obj_cutout.py <image.png> [<image2.png> ...] --model isnet|birefnet --out <dir> [--pad 24] [--no-crop]

Models (onnxruntime, CPU) live in C:\\Users\\Amir\\tools\\objcut\\models (downloaded 2026-10-02 from the rembg project's v0.0.0 release, with his yes):
  isnet      isnet-general-use.onnx                                   IS-Net, DIS project (Apache-2.0), 178 MB, 1024 px
  birefnet   BiRefNet-general-bb_swin_v1_tiny-epoch_232.onnx           BiRefNet tiny (MIT), 224 MB, 1024 px
The two steps after the model are ours: (1) the matte is cleaned (a small threshold ramp, the largest blobs kept), (2) edge colour is decontaminated against the flat
background colour (F = (I - (1-a) B) / a) so no grey halo shows on a dark or clay card. Output: RGBA PNG, cropped to the object with a pad.
"""
import argparse
import os
import sys

import numpy as np
import onnxruntime as ort
from PIL import Image
from scipy import ndimage as ndi

MODELS = r"C:\Users\Amir\tools\objcut\models"
SPEC = {
    "isnet": ("isnet-general-use.onnx", (0.485, 0.456, 0.406), (1.0, 1.0, 1.0), False),
    "birefnet": ("birefnet-tiny.onnx", (0.485, 0.456, 0.406), (0.229, 0.224, 0.225), True),
}
_SESS = {}


def session(model):
    if model not in _SESS:
        so = ort.SessionOptions()
        so.intra_op_num_threads = os.cpu_count() or 4
        _SESS[model] = ort.InferenceSession(os.path.join(MODELS, SPEC[model][0]), so, providers=["CPUExecutionProvider"])
    return _SESS[model]


def matte(img, model):
    """The model's alpha for an RGB PIL image, at the image's own size, 0..1."""
    name, mean, std, sig = SPEC[model]
    s = session(model)
    im = img.convert("RGB").resize((1024, 1024), Image.LANCZOS)
    a = np.asarray(im).astype(np.float32)
    a = a / max(a.max(), 1e-6)
    a = (a - np.array(mean, np.float32)) / np.array(std, np.float32)
    x = a.transpose(2, 0, 1)[None].astype(np.float32)
    out = s.run(None, {s.get_inputs()[0].name: x})[0]
    p = out[0, 0] if out.ndim == 4 else out[0]
    if sig or p.min() < 0 or p.max() > 1.0001:
        p = 1.0 / (1.0 + np.exp(-p))
    p = (p - p.min()) / max(p.max() - p.min(), 1e-6)
    m = Image.fromarray((p * 255).astype(np.uint8)).resize(img.size, Image.LANCZOS)
    return np.asarray(m).astype(np.float32) / 255.0


def background_colour(rgb):
    """The flat studio grey: the median of a thin frame around the picture."""
    h, w, _ = rgb.shape
    t = max(6, h // 64)
    ring = np.concatenate([rgb[:t].reshape(-1, 3), rgb[-t:].reshape(-1, 3), rgb[:, :t].reshape(-1, 3), rgb[:, -t:].reshape(-1, 3)])
    return np.median(ring, axis=0).astype(np.float32)


def clean(m):
    """Ramp the matte so the soft floor shadow and the model's haze go, keep the edge soft, drop small islands."""
    m = np.clip((m - 0.12) / 0.70, 0, 1)
    solid = m > 0.5
    lab, n = ndi.label(solid)
    if n > 1:
        sizes = ndi.sum(solid, lab, range(1, n + 1))
        keep = [i + 1 for i, sz in enumerate(sizes) if sz >= 0.02 * sizes.max()]  # keep every real part (cones, a racket and its strings), drop dust
        near = ndi.binary_dilation(np.isin(lab, keep), iterations=3)
        m = m * near
    return m


def cut(path, model, pad, crop):
    img = Image.open(path).convert("RGB")
    rgb = np.asarray(img).astype(np.float32)
    a = clean(matte(img, model))
    bg = background_colour(rgb)
    al = np.maximum(a, 1e-3)[..., None]
    fg = np.clip((rgb - (1 - a)[..., None] * bg) / al, 0, 255)
    fg = np.where(a[..., None] > 0.02, fg, rgb)
    out = np.dstack([fg, a * 255]).astype(np.uint8)
    im = Image.fromarray(out, "RGBA")
    if crop:
        ys, xs = np.where(a > 0.04)
        if len(xs):
            x0, x1, y0, y1 = max(0, xs.min() - pad), min(im.width, xs.max() + pad), max(0, ys.min() - pad), min(im.height, ys.max() + pad)
            im = im.crop((x0, y0, x1, y1))
    return im


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("images", nargs="+")
    ap.add_argument("--model", default="isnet", choices=list(SPEC))
    ap.add_argument("--out", required=True)
    ap.add_argument("--pad", type=int, default=24)
    ap.add_argument("--no-crop", action="store_true")
    o = ap.parse_args()
    os.makedirs(o.out, exist_ok=True)
    for p in o.images:
        im = cut(p, o.model, o.pad, not o.no_crop)
        dst = os.path.join(o.out, os.path.splitext(os.path.basename(p))[0] + ".png")
        im.save(dst)
        print("cut", os.path.basename(p), "->", dst, im.size)
