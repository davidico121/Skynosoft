#!/usr/bin/env python3
"""Slice a tall email design image into full-width strips for a Klaviyo template.

Two subcommands:

  auto IMAGE [--scale 3] [--min-gap 8] [--tol 6] [--write-cuts cuts.json --prefix NAME]
      Finds "flat" bands: runs of rows where every pixel across the full width
      is (almost) the same color. Cutting inside a flat band can never slice
      through content. Prints the bands and the suggested cut rows in design
      pixels (image pixels / scale). With --write-cuts it also writes a draft
      cuts file with one strip between each pair of suggested cuts.

  cut IMAGE CUTS_JSON OUT_DIR [--scale 3] [--quality 90]
      Writes one JPEG per entry of CUTS_JSON, then stitches them back together
      and diffs against the original so you know nothing was lost.

CUTS_JSON is a list of {"name", "y0", "y1", "x0"?, "x1"?} in DESIGN pixels
(for a 600px email exported at 3x, the image is 1800px wide and design pixels
are image pixels / 3). x0/x1 default to the full width; use them for side by
side tiles (two half width pieces that go in a two column row).

Needs Pillow and numpy:  pip install pillow numpy
"""
import argparse, json, os, sys
import numpy as np
from PIL import Image

Image.MAX_IMAGE_PIXELS = None


def load(path):
    return Image.open(path).convert("RGB")


def flat_bands(arr, scale, min_gap, tol):
    # a row is flat if, per channel, max - min across the width is <= tol
    spread = arr.max(axis=1).astype(int) - arr.min(axis=1).astype(int)  # (H, 3)
    flat = (spread <= tol).all(axis=1)
    bands, start = [], None
    for y, f in enumerate(flat):
        if f and start is None:
            start = y
        if (not f or y == len(flat) - 1) and start is not None:
            end = y if f else y - 1
            if (end - start + 1) >= min_gap * scale:
                mid = (start + end) // 2
                color = "#%02X%02X%02X" % tuple(arr[mid, 0])
                bands.append({"y0": round(start / scale, 2), "y1": round((end + 1) / scale, 2),
                              "height": round((end - start + 1) / scale, 2), "color": color})
            start = None
    return bands


def cmd_auto(a):
    im = load(a.image)
    arr = np.asarray(im)
    bands = flat_bands(arr, a.scale, a.min_gap, a.tol)
    total = im.height / a.scale
    cuts = [round((b["y0"] + b["y1"]) / 2) for b in bands if 0 < b["y0"] and b["y1"] < total]
    print(f"image {im.width}x{im.height}px -> design {im.width / a.scale:g}x{total:g}px at {a.scale}x")
    print(f"{len(bands)} flat bands (>= {a.min_gap}px tall):")
    for b in bands:
        print(f"  y {b['y0']:>8} .. {b['y1']:<8} ({b['height']}px) {b['color']}")
    print("every safe cut row (design px):", cuts)
    print("These are OPTIONS, not a plan: pick the ones at section boundaries (use --min-gap 40")
    print("to see fewer). Photos and gradients are never flat, so a section that ends in a")
    print("gradient needs a cut chosen by eye. Look at the image before trusting any cut.")
    if bands and bands[-1]["y1"] >= total - 0.5:
        print(f"note: the last band runs to the image bottom, content ends near y={bands[-1]['y0']}")
    if a.write_cuts:
        end = bands[-1]["y0"] if bands and bands[-1]["y1"] >= total - 0.5 else total
        edges = [0] + [c for c in cuts if c < end] + [round(end)]
        out = []
        for i, (y0, y1) in enumerate(zip(edges, edges[1:]), 1):
            if y1 > y0:
                out.append({"name": f"{a.prefix}_{i:02d}_section", "y0": y0, "y1": y1})
        json.dump(out, open(a.write_cuts, "w"), indent=2)
        print(f"draft cuts written to {a.write_cuts}: rename the roles, merge or split as needed")


def cmd_cut(a):
    im = load(a.image)
    cuts = json.load(open(a.cuts))
    os.makedirs(a.out_dir, exist_ok=True)
    s = a.scale
    for c in cuts:
        x0, x1 = int(c.get("x0", 0) * s), int(c.get("x1", im.width / s) * s)
        y0, y1 = int(round(c["y0"] * s)), int(round(c["y1"] * s))
        piece = im.crop((x0, y0, x1, y1))
        path = os.path.join(a.out_dir, c["name"] + ".jpg")
        piece.save(path, quality=a.quality, subsampling=0, optimize=True)
        kb = os.path.getsize(path) // 1024
        flag = "  <-- over 5MB, Klaviyo will refuse it" if kb > 5000 else ""
        print(f"{c['name']:<40} {piece.width}x{piece.height}  {kb} KB{flag}")
    # stitch check
    y_top = int(round(min(c["y0"] for c in cuts) * s))
    y_bot = int(round(max(c["y1"] for c in cuts) * s))
    canvas = Image.new("RGB", (im.width, y_bot), (255, 0, 255))
    for c in cuts:
        x0 = int(c.get("x0", 0) * s)
        y0 = int(round(c["y0"] * s))
        canvas.paste(Image.open(os.path.join(a.out_dir, c["name"] + ".jpg")), (x0, y0))
    diff = np.abs(np.asarray(canvas.crop((0, y_top, im.width, y_bot))).astype(int)
                  - np.asarray(im.crop((0, y_top, im.width, y_bot))).astype(int)).max(axis=2)
    bad = int((diff > 90).sum())  # JPEG ringing on sharp text edges stays well below this
    print(f"stitch check: max diff {diff.max()}, mean {diff.mean():.2f}, pixels off by >90: {bad}")
    print("OK: strips reassemble to the original." if bad == 0 else
          "PROBLEM: gaps, overlaps or missing rows. Fix the cut list before uploading.")
    canvas.resize((im.width // 3, canvas.height // 3)).save(os.path.join(a.out_dir, "_stitched_preview.png"))
    return 0 if bad == 0 else 1


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = p.add_subparsers(dest="cmd", required=True)
    a = sub.add_parser("auto")
    a.add_argument("image")
    a.add_argument("--scale", type=float, default=3)
    a.add_argument("--min-gap", type=float, default=8, help="min flat band height in design px")
    a.add_argument("--tol", type=int, default=6, help="per-channel color spread still counted as flat")
    a.add_argument("--write-cuts")
    a.add_argument("--prefix", default="strip")
    c = sub.add_parser("cut")
    c.add_argument("image")
    c.add_argument("cuts")
    c.add_argument("out_dir")
    c.add_argument("--scale", type=float, default=3)
    c.add_argument("--quality", type=int, default=90)
    args = p.parse_args()
    if args.cmd == "auto":
        cmd_auto(args)
    else:
        sys.exit(cmd_cut(args))


if __name__ == "__main__":
    main()
