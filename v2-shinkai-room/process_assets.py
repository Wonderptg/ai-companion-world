#!/usr/bin/env python3
"""
Process all V2 Makoto Shinkai x Ghibli seated-table room assets:
1. 1920x1080 room_empty_bg.png
2. Precision foreground occluders:
   - table_fg.png (chabudai wooden table + both iced barley tea glasses + open book)
   - door_frame_fg.png (doorway top header + right jamb/fusuma wall)
   - noren_left.png & noren_right.png (split cream linen curtains that sway as she passes!)
3. Pixel-locked seated layers (background outside character/glass region locked to room_empty_bg):
   - Outfit A: seated_A_neutral, seated_A_talk, seated_A_blink, seated_A_sip, seated_A_lean, seated_A_read
   - Outfit B: seated_B_neutral, seated_B_talk, seated_B_blink
4. Clean alpha-matted full-body sprites (corner flood-fill + 1px defringe + baseline/center alignment):
   - standup_A_0..2
   - walk_A_0..2 (clean 3-step stride from rear-right walk sheet)
   - peek_A
   - walk_B_0..3
   - reveal_B_twirl, reveal_B_stand
   - sitdown_B_0..2
5. QA contact sheets (qa_fg_masks.png & qa_sprites_check.png).
"""
import json
import os
from collections import deque
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

BRAIN = "/Users/wonder/.gemini/antigravity/brain/01c3f263-6faf-40e6-808b-dc6d513dcf86"
OUT_DIR = os.path.join(BRAIN, "scratch/shinkai-room-v2/assets")
QA_DIR = os.path.join(BRAIN, "scratch/shinkai-room-v2")
os.makedirs(OUT_DIR, exist_ok=True)

W, H = 1920, 1080


def load_1080(rel_name):
    path = os.path.join(BRAIN, rel_name)
    im = Image.open(path).convert("RGB")
    if im.size != (W, H):
        im = im.resize((W, H), Image.LANCZOS)
    return im


def make_soft_ellipse_mask(size, box, feather=18):
    mask = Image.new("L", size, 0)
    d = ImageDraw.Draw(mask)
    d.ellipse(box, fill=255)
    if feather > 0:
        mask = mask.filter(ImageFilter.GaussianBlur(feather))
    return mask


def make_soft_rect_mask(size, box, feather=24):
    mask = Image.new("L", size, 0)
    d = ImageDraw.Draw(mask)
    d.rounded_rectangle(box, radius=40, fill=255)
    if feather > 0:
        mask = mask.filter(ImageFilter.GaussianBlur(feather))
    return mask


def lock_to_empty_bg(img_rgb, empty_rgb, keep_box, feather=28):
    """Keep img_rgb inside keep_box (character + right glass + cushion) and lock outer room to empty_rgb."""
    mask = make_soft_rect_mask((W, H), keep_box, feather=feather)
    return Image.composite(img_rgb, empty_rgb, mask)


def build_foreground_occluders(empty_rgb):
    # 1. table_fg.png: chabudai wooden table + left & right iced tea glasses + open book
    mask = Image.new("L", (W, H), 0)
    d = ImageDraw.Draw(mask)
    # Table polygon (measured carefully on 100px grid, carving out empty space left of table leg!)
    table_poly = [
        (0, 804),
        (505, 710),
        (1213, 822),
        (1213, 858),
        (1162, 886),
        (1162, 1080),
        (1082, 1080),
        (1082, 928),
        (795, 1080),
        (0, 1080),
    ]
    d.polygon(table_poly, fill=255)
    # Left glass protruding above table back edge (x=305..410, y=667..780)
    d.polygon([(306, 678), (409, 678), (402, 775), (314, 775)], fill=255)
    d.ellipse((306, 665, 409, 694), fill=255)
    # Right glass protruding above table back edge (x=722..826, y=678..820)
    d.polygon([(722, 690), (826, 690), (818, 815), (730, 815)], fill=255)
    d.ellipse((722, 677, 826, 706), fill=255)
    # Subtle 1.2px edge antialias
    mask = mask.filter(ImageFilter.GaussianBlur(1.2))
    table_fg = empty_rgb.convert("RGBA")
    table_fg.putalpha(mask)
    table_fg.save(os.path.join(OUT_DIR, "table_fg.png"))

    # 2. door_frame_fg.png: upper doorway lintel + right wooden jamb & fusuma wall (occludes her body stepping into hallway)
    dmask = Image.new("L", (W, H), 0)
    dd = ImageDraw.Draw(dmask)
    # Upper header above noren rod
    dd.rectangle((1520, 0, 1920, 178), fill=255)
    # Right jamb + fusuma sliding door right of doorway opening (x >= 1796)
    dd.rectangle((1796, 170, 1920, 680), fill=255)
    dmask = dmask.filter(ImageFilter.GaussianBlur(1.0))
    door_fg = empty_rgb.convert("RGBA")
    door_fg.putalpha(dmask)
    door_fg.save(os.path.join(OUT_DIR, "door_frame_fg.png"))

    # 3. Split noren curtain panels (cropped with clean pivot metadata so they can sway gently when she walks through!)
    # Left noren panel: x=1565..1677, y=174..494
    noren_l_box = (1565, 174, 1678, 495)
    noren_l = empty_rgb.crop(noren_l_box).convert("RGBA")
    # Softly mask 2px edges and clean slight shadow/gap along bottom
    arr_l = np.array(noren_l)
    # Keep alpha=255 inside, 1px feathered border
    al = np.full(arr_l.shape[:2], 255, dtype=np.uint8)
    al[0, :] = 200
    al[-1, :] = 180
    al[:, 0] = 200
    al[:, -1] = 200
    arr_l[:, :, 3] = al
    Image.fromarray(arr_l).save(os.path.join(OUT_DIR, "noren_left.png"))

    # Right noren panel: x=1679..1793, y=169..496
    noren_r_box = (1679, 169, 1794, 496)
    noren_r = empty_rgb.crop(noren_r_box).convert("RGBA")
    arr_r = np.array(noren_r)
    ar = np.full(arr_r.shape[:2], 255, dtype=np.uint8)
    ar[0, :] = 200
    ar[-1, :] = 180
    ar[:, 0] = 200
    ar[:, -1] = 200
    arr_r[:, :, 3] = ar
    Image.fromarray(arr_r).save(os.path.join(OUT_DIR, "noren_right.png"))

    # Build QA visualization of foreground occluders on dark magenta checker so masks are crystal clear to inspect
    qa = Image.new("RGB", (W, H), (45, 22, 58))
    qa.paste(table_fg, (0, 0), table_fg)
    qa.paste(door_fg, (0, 0), door_fg)
    qa.paste(Image.fromarray(arr_l), (noren_l_box[0], noren_l_box[1]), Image.fromarray(arr_l))
    qa.paste(Image.fromarray(arr_r), (noren_r_box[0], noren_r_box[1]), Image.fromarray(arr_r))
    qa.resize((1280, 720), Image.LANCZOS).save(os.path.join(QA_DIR, "qa_fg_masks.png"))
    return {
        "noren_left_box": list(noren_l_box),
        "noren_right_box": list(noren_r_box),
    }


def flood_fill_matte(im_rgb, tol=24.0, seed_bottom=True):
    """
    Remove uniform pale-cream background by BFS flood-fill from image borders.
    Uses median corner color, Euclidean RGB tolerance, + enclosed-gap cleanup + 1px edge defringe.
    """
    arr = np.array(im_rgb, dtype=np.float32)
    h, w, _ = arr.shape
    # Sample top-left & top-right corners (12x12)
    corners = np.concatenate([
        arr[:12, :12].reshape(-1, 3),
        arr[:12, -12:].reshape(-1, 3),
    ], axis=0)
    bg_color = np.median(corners, axis=0)

    dist = np.linalg.norm(arr - bg_color, axis=2)
    is_bg_cand = dist <= tol

    bg_mask = np.zeros((h, w), dtype=bool)
    q = deque()

    def try_seed(y, x):
        if is_bg_cand[y, x] and not bg_mask[y, x]:
            bg_mask[y, x] = True
            q.append((y, x))

    for x in range(w):
        try_seed(0, x)
        if seed_bottom:
            try_seed(h - 1, x)
    for y in range(h):
        try_seed(y, 0)
        try_seed(y, w - 1)

    while q:
        cy, cx = q.popleft()
        for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
            if 0 <= ny < h and 0 <= nx < w and not bg_mask[ny, nx] and is_bg_cand[ny, nx]:
                bg_mask[ny, nx] = True
                q.append((ny, nx))

    # Keep ONLY strict exterior BFS flood-fill (anime lineart encloses all white blouses & socks cleanly!).
    # Only clear interior enclosed background pockets (e.g., narrow vertical gap between calves/ankles)
    # that match exact flat cream background color tightly.
    gx = np.abs(np.diff(arr, axis=1, prepend=arr[:, :1, :])).sum(axis=2)
    gy = np.abs(np.diff(arr, axis=0, prepend=arr[:1, :, :])).sum(axis=2)
    flat_exact_bg = (dist <= 7.0) & ((gx + gy) < 12.0) & (~bg_mask)
    visited = np.zeros((h, w), dtype=bool)
    ys, xs = np.where(flat_exact_bg)
    for sy, sx in zip(ys, xs):
        if visited[sy, sx]:
            continue
        comp = []
        cq = deque([(sy, sx)])
        visited[sy, sx] = True
        while cq:
            cy, cx = cq.popleft()
            comp.append((cy, cx))
            for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
                if 0 <= ny < h and 0 <= nx < w and not visited[ny, nx] and flat_exact_bg[ny, nx]:
                    visited[ny, nx] = True
                    cq.append((ny, nx))
        if len(comp) >= 28:
            c_arr = np.array([arr[y, x] for y, x in comp])
            # Strictly require warm cream hue (R - B >= 8) matching exact backdrop so cool-white blouses & socks are NEVER touched!
            mean_rgb = c_arr.mean(axis=0)
            if np.linalg.norm(mean_rgb - bg_color) <= 5.5 and (mean_rgb[0] - mean_rgb[2]) >= 8.0 and c_arr.std() <= 4.0:
                pq = deque(comp)
                for y, x in comp:
                    bg_mask[y, x] = True
                while pq:
                    cy, cx = pq.popleft()
                    for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
                        if 0 <= ny < h and 0 <= nx < w and not bg_mask[ny, nx] and dist[ny, nx] <= 19.0:
                            bg_mask[ny, nx] = True
                            pq.append((ny, nx))

    alpha = np.where(bg_mask, 0, 255).astype(np.uint8)

    # Soften 1px anti-aliased fringe where pixels adjacent to bg_mask are close to bg_color
    bg_dilated = np.zeros_like(bg_mask)
    bg_dilated[1:, :] |= bg_mask[:-1, :]
    bg_dilated[:-1, :] |= bg_mask[1:, :]
    bg_dilated[:, 1:] |= bg_mask[:, :-1]
    bg_dilated[:, :-1] |= bg_mask[:, 1:]
    edge = (~bg_mask) & bg_dilated
    # Ramp alpha smoothly on fringe pixels whose color is somewhat close to bg
    fringe_alpha = np.clip((dist - tol * 0.65) / (tol * 1.15), 0.0, 1.0) * 255.0
    alpha = np.where(edge & (dist < tol * 1.7), np.minimum(alpha, fringe_alpha.astype(np.uint8)), alpha)

    # Slight RGB color decontamination on semi-transparent edge pixels
    rgb_out = arr.copy()
    semi = (alpha > 0) & (alpha < 235)
    if np.any(semi):
        a_f = (alpha[semi] / 255.0)[:, None]
        # Pull partially blended edge pixels away from cream bg
        decon = (rgb_out[semi] - (1.0 - a_f) * bg_color[None, :]) / np.maximum(a_f, 0.25)
        rgb_out[semi] = np.clip(decon, 0, 255)

    rgba = np.dstack([rgb_out.astype(np.uint8), alpha])
    return Image.fromarray(rgba, mode="RGBA")


def find_horizontal_segments(rgba_im, min_width=50):
    """Find separated horizontal character columns in a sprite sheet via alpha column projection."""
    alpha = np.array(rgba_im)[:, :, 3]
    col_has = (alpha > 25).sum(axis=0) > 8
    segs = []
    in_seg = False
    start = 0
    for x, val in enumerate(col_has):
        if val and not in_seg:
            in_seg = True
            start = x
        elif not val and in_seg:
            in_seg = False
            if x - start >= min_width:
                segs.append((start, x))
    if in_seg and len(col_has) - start >= min_width:
        segs.append((start, len(col_has)))
    return segs


def normalize_sprite_list(crops, pad_x=24, pad_top=20, pad_bot=12):
    """
    Place cropped RGBA sprites onto a shared canvas size with:
    - Exact shared bottom foot baseline (y = out_h - pad_bot)
    - Horizontal center aligned to torso/body median X
    """
    tight = []
    for im in crops:
        bbox = im.getbbox()
        if not bbox:
            continue
        c = im.crop(bbox)
        # Compute horizontal center of mass (weighted toward upper-mid torso so arm/leg swings don't jitter X)
        arr = np.array(c)
        a = arr[:, :, 3] > 30
        ch, cw = a.shape
        torso = a[int(ch * 0.12):int(ch * 0.60), :]
        ys, xs = np.where(torso)
        cx = float(np.median(xs)) if len(xs) else cw / 2.0
        tight.append((c, cx, cw, ch))

    max_h = max(ch for _, _, _, ch in tight)
    max_left = max(int(round(cx)) for _, cx, _, _ in tight)
    max_right = max(int(round(cw - cx)) for _, cx, cw, _ in tight)

    out_w = max_left + max_right + pad_x * 2
    out_h = max_h + pad_top + pad_bot
    anchor_x = max_left + pad_x
    anchor_y = out_h - pad_bot

    results = []
    for c, cx, cw, ch in tight:
        canvas = Image.new("RGBA", (out_w, out_h), (0, 0, 0, 0))
        dx = int(round(anchor_x - cx))
        dy = int(round(anchor_y - ch))
        canvas.paste(c, (dx, dy), c)
        results.append(canvas)
    return results, {"w": out_w, "h": out_h, "anchorX": anchor_x, "anchorY": anchor_y}


def process_sheet(src_name, prefix, expected_count=None, take_indices=None, tol=24.0):
    im = Image.open(os.path.join(BRAIN, src_name)).convert("RGB")
    rgba = flood_fill_matte(im, tol=tol, seed_bottom=True)
    segs = find_horizontal_segments(rgba, min_width=40)
    print(f"[{prefix}] detected {len(segs)} segments in {src_name}: {segs}")
    crops = []
    for x0, x1 in segs:
        sub = rgba.crop((max(0, x0 - 4), 0, min(rgba.width, x1 + 4), rgba.height))
        crops.append(sub)
    if take_indices is not None:
        crops = [crops[i] for i in take_indices]
    elif expected_count is not None and len(crops) != expected_count:
        print(f"  WARNING: expected {expected_count} segments, got {len(crops)}")
    normed, meta = normalize_sprite_list(crops)
    files = []
    for i, sp in enumerate(normed):
        fname = f"{prefix}_{i}.png"
        sp.save(os.path.join(OUT_DIR, fname))
        files.append(fname)
    return files, meta, normed


def main():
    manifest = {"resolution": [W, H]}

    # 1. Room empty bg + foreground occluders
    empty_rgb = load_1080("v2_room_empty_1798339957201.jpg")
    empty_rgb.save(os.path.join(OUT_DIR, "room_empty_bg.png"))
    manifest["fg"] = build_foreground_occluders(empty_rgb)

    # 2. Seated Outfit A (pixel-locked to empty_bg outside character/cushion/right-glass region)
    # Keep box generously covers Natsu + her right-hand tea glass + cushion + book edge (x=420..1500, y=90..1080)
    seated_keep = (450, 80, 1500, 1080)
    a_neutral_raw = load_1080("natsu_sunlit_japanese_room_pov_v2_1798338293250.jpg")
    a_neutral = lock_to_empty_bg(a_neutral_raw, empty_rgb, seated_keep, feather=30)
    a_neutral.save(os.path.join(OUT_DIR, "seated_A_neutral.png"))

    # Face oval for Outfit A (measured on 1920x1080: head center ~945,355; face oval x=810..1075, y=220..495)
    face_mask_A = make_soft_ellipse_mask((W, H), (810, 225, 1075, 495), feather=18)
    a_talk_raw = load_1080("v2_a_seated_talk_1798339951875.jpg")
    a_blink_raw = load_1080("v2_a_seated_blink_1798339931218.jpg")
    Image.composite(a_talk_raw, a_neutral, face_mask_A).save(os.path.join(OUT_DIR, "seated_A_talk.png"))
    Image.composite(a_blink_raw, a_neutral, face_mask_A).save(os.path.join(OUT_DIR, "seated_A_blink.png"))

    # Seated A micro-actions (locked outside seated_keep so room background never twitches!)
    for key, src in [
        ("seated_A_sip", "v2_a_seated_sip_1798341538501.jpg"),
        ("seated_A_lean", "v2_a_seated_lean_1798340641255.jpg"),
        ("seated_A_read", "v2_a_seated_read_1798340450042.jpg"),
    ]:
        im = lock_to_empty_bg(load_1080(src), empty_rgb, seated_keep, feather=30)
        im.save(os.path.join(OUT_DIR, f"{key}.png"))

    # 3. Seated Outfit B (pixel-locked to empty_bg + face-oval locked talk/blink)
    b_neutral_raw = load_1080("v2_b_seated_neutral_1798342038542.jpg")
    b_neutral = lock_to_empty_bg(b_neutral_raw, empty_rgb, seated_keep, feather=30)
    b_neutral.save(os.path.join(OUT_DIR, "seated_B_neutral.png"))

    face_mask_B = make_soft_ellipse_mask((W, H), (810, 225, 1075, 495), feather=18)
    b_talk_raw = load_1080("v2_b_seated_talk_1798346863038.jpg")
    b_blink_raw = load_1080("v2_b_seated_blink_1798346820508.jpg")
    Image.composite(b_talk_raw, b_neutral, face_mask_B).save(os.path.join(OUT_DIR, "seated_B_talk.png"))
    Image.composite(b_blink_raw, b_neutral, face_mask_B).save(os.path.join(OUT_DIR, "seated_B_blink.png"))

    # 4. Process all standing/walking/transition sprite sheets
    qa_samples = []

    f_standA, m_standA, sp_standA = process_sheet("v2_a_standup_sheet_1798342068390.jpg", "standup_A", expected_count=3, tol=24.0)
    manifest["standup_A"] = {"files": f_standA, **m_standA}
    qa_samples.extend([(f"standA_{i}", sp) for i, sp in enumerate(sp_standA)])

    # Walk A away: 6 frames generated, frames 0,1,2 form a super clean 3-frame stride
    f_walkA, m_walkA, sp_walkA = process_sheet("v2_a_walk_away_sheet_1798347339684.jpg", "walk_A", take_indices=[0, 1, 2], tol=23.0)
    manifest["walk_A"] = {"files": f_walkA, **m_walkA}
    qa_samples.extend([(f"walkA_{i}", sp) for i, sp in enumerate(sp_walkA)])

    # Peek A (single full-body sprite)
    f_peekA, m_peekA, sp_peekA = process_sheet("v2_a_door_peek_1798349641969.jpg", "peek_A", expected_count=1, tol=24.0)
    manifest["peek_A"] = {"files": f_peekA, **m_peekA}
    qa_samples.append(("peekA", sp_peekA[0]))

    # Walk B toward: 4 frames
    f_walkB, m_walkB, sp_walkB = process_sheet("v2_b_walk_toward_sheet_1798348669936.jpg", "walk_B", expected_count=4, tol=23.0)
    manifest["walk_B"] = {"files": f_walkB, **m_walkB}
    qa_samples.extend([(f"walkB_{i}", sp) for i, sp in enumerate(sp_walkB)])

    # Reveal B (left = twirl, right = stand)
    f_revB, m_revB, sp_revB = process_sheet("v2_b_midground_reveal_1798348309259.jpg", "reveal_B", expected_count=2, tol=23.0)
    manifest["reveal_B"] = {"files": f_revB, **m_revB}
    qa_samples.extend([("revB_twirl", sp_revB[0]), ("revB_stand", sp_revB[1])])

    # Sit-down B (3 frames)
    f_sitB, m_sitB, sp_sitB = process_sheet("v2_b_sitdown_sheet_1798349632631.jpg", "sitdown_B", expected_count=3, tol=23.0)
    manifest["sitdown_B"] = {"files": f_sitB, **m_sitB}
    qa_samples.extend([(f"sitB_{i}", sp) for i, sp in enumerate(sp_sitB)])

    with open(os.path.join(OUT_DIR, "assets_manifest.json"), "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2, ensure_ascii=False)

    # Build QA sprite contact sheet on dark teal background so any stray halo or missing white blouse pops out immediately!
    cols = 6
    cell_w, cell_h = 240, 320
    rows = (len(qa_samples) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * cell_w, rows * cell_h), (32, 62, 72))
    draw = ImageDraw.Draw(sheet)
    for idx, (label, sp) in enumerate(qa_samples):
        r, c = divmod(idx, cols)
        x0, y0 = c * cell_w, r * cell_h
        # Fit sprite inside cell
        scale = min((cell_w - 20) / sp.width, (cell_h - 36) / sp.height)
        nw, nh = max(1, int(sp.width * scale)), max(1, int(sp.height * scale))
        sp_s = sp.resize((nw, nh), Image.LANCZOS)
        sheet.paste(sp_s, (x0 + (cell_w - nw) // 2, y0 + cell_h - 10 - nh), sp_s)
        draw.rectangle((x0, y0, x0 + cell_w - 1, y0 + cell_h - 1), outline=(70, 110, 120))
        draw.text((x0 + 8, y0 + 6), label, fill=(255, 240, 180))
    sheet.save(os.path.join(QA_DIR, "qa_sprites_check.png"))
    print("DONE! Manifest & QA sheets saved.")


if __name__ == "__main__":
    main()
