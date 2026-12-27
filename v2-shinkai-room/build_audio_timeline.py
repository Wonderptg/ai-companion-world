#!/usr/bin/env python3
"""
Build V2 stereo master soundtrack (48kHz stereo WAV) and synchronized timeline.json
with 60Hz RMS lip-sync envelopes, spatial panning, muffled behind-noren EQ,
iced tea clink SFX, soft tatami sock footsteps, linen curtain rustle, wind chime,
and a gentle Makoto Shinkai summer afternoon piano & breeze bed.
"""
import json
import math
import os
import subprocess
import wave
import numpy as np

BRAIN = "/Users/wonder/.gemini/antigravity/brain/01c3f263-6faf-40e6-808b-dc6d513dcf86"
BASE = os.path.join(BRAIN, "scratch/shinkai-room-v2")
AUDIO_DIR = os.path.join(BASE, "audio")
FFMPEG = "/opt/homebrew/bin/ffmpeg"
SR = 48000


def load_mono_48k(path):
    """Decode any WAV to normalized float32 mono 48kHz via ffmpeg."""
    cmd = [
        FFMPEG, "-v", "error", "-i", path,
        "-ac", "1", "-ar", str(SR), "-f", "f32le", "pipe:1"
    ]
    raw = subprocess.check_output(cmd)
    arr = np.frombuffer(raw, dtype=np.float32).copy()
    peak = np.max(np.abs(arr)) + 1e-8
    if peak > 0.95:
        arr = arr * (0.90 / peak)
    elif peak < 0.45:
        arr = arr * (0.72 / peak)
    return arr


def lowpass_1pole(x, cutoff_hz):
    rc = 1.0 / (2.0 * math.pi * cutoff_hz)
    dt = 1.0 / SR
    alpha = dt / (rc + dt)
    y = np.empty_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc += alpha * (x[i] - acc)
        y[i] = acc
    return y


def add_stereo(buf, mono, start_sec, gain=1.0, pan=0.0):
    """pan in [-1 (left), +1 (right)] using equal-power law."""
    idx = int(round(start_sec * SR))
    if idx >= len(buf) or len(mono) == 0:
        return
    n = min(len(mono), len(buf) - idx)
    if n <= 0:
        return
    angle = (pan + 1.0) * 0.25 * math.pi
    gl = math.cos(angle) * gain
    gr = math.sin(angle) * gain
    buf[idx:idx + n, 0] += mono[:n] * gl
    buf[idx:idx + n, 1] += mono[:n] * gr


def synth_ice_clink(dur=0.42):
    """Delicate crystal glass + ice cube clink SFX."""
    t = np.arange(int(SR * dur), dtype=np.float32) / SR
    sig = np.zeros_like(t)
    for offset, f0, amp in [(0.0, 2680, 0.28), (0.045, 3420, 0.22), (0.11, 2950, 0.14)]:
        m = t >= offset
        tt = t[m] - offset
        env = np.exp(-tt * 22.0)
        sig[m] += amp * env * (np.sin(2 * math.pi * f0 * tt) + 0.45 * np.sin(2 * math.pi * (f0 * 1.49) * tt))
    return sig.astype(np.float32)


def synth_sock_step(dur=0.14):
    """Soft muted sock footstep on woven Japanese tatami mat."""
    n = int(SR * dur)
    t = np.arange(n, dtype=np.float32) / SR
    rng = np.random.default_rng(42)
    noise = rng.normal(0, 1, n).astype(np.float32)
    low = lowpass_1pole(noise, 320.0)
    brush = lowpass_1pole(noise, 1400.0) - lowpass_1pole(noise, 550.0)
    thump = np.sin(2 * math.pi * 88.0 * t) * np.exp(-t * 42.0)
    env = np.exp(-t * 28.0) * np.minimum(1.0, t / 0.012)
    return (0.55 * thump + 0.9 * low * env + 0.18 * brush * env).astype(np.float32)


def synth_curtain_rustle(dur=0.65):
    """Soft linen noren curtain swish."""
    n = int(SR * dur)
    t = np.arange(n, dtype=np.float32) / SR
    rng = np.random.default_rng(108)
    noise = rng.normal(0, 1, n).astype(np.float32)
    bp = lowpass_1pole(noise, 2400.0) - lowpass_1pole(noise, 480.0)
    env = np.sin(math.pi * np.clip(t / dur, 0, 1)) ** 1.4
    return (bp * env * 0.48).astype(np.float32)


def synth_wind_chime(dur=2.4):
    """Clear Japanese furin (glass wind chime) shimmer."""
    t = np.arange(int(SR * dur), dtype=np.float32) / SR
    sig = np.zeros_like(t)
    notes = [(0.0, 2093.0, 0.22), (0.14, 2637.0, 0.18), (0.31, 3136.0, 0.16), (0.52, 2349.3, 0.12)]
    for off, f, amp in notes:
        m = t >= off
        tt = t[m] - off
        env = np.exp(-tt * 2.2) * np.minimum(1.0, tt / 0.004)
        sig[m] += amp * env * (np.sin(2 * math.pi * f * tt) + 0.25 * np.sin(2 * math.pi * (f * 2.76) * tt) * np.exp(-tt * 4.5))
    return sig.astype(np.float32)


def synth_summer_bed(total_sec):
    """Gentle Shinkai summer afternoon piano arpeggio + airy breeze bed (stereo)."""
    n = int(SR * total_sec)
    t = np.arange(n, dtype=np.float32) / SR
    out = np.zeros((n, 2), dtype=np.float32)

    # Soft airy breeze & distant cicada shimmer (very subtle so voice stays crystal clear!)
    rng = np.random.default_rng(7)
    wn = rng.normal(0, 1, n).astype(np.float32)
    breeze_l = lowpass_1pole(wn, 380.0) * (0.018 + 0.008 * np.sin(2 * math.pi * 0.12 * t))
    breeze_r = lowpass_1pole(np.roll(wn, 2400), 420.0) * (0.018 + 0.008 * np.cos(2 * math.pi * 0.11 * t))
    out[:, 0] += breeze_l
    out[:, 1] += breeze_r

    # Very subtle distant summer cicada warmth (filtered high shimmer)
    cic = (np.sin(2 * math.pi * 4180.0 * t) * 0.5 + np.sin(2 * math.pi * 4320.0 * t) * 0.5)
    cic_mod = 0.0022 * (0.6 + 0.4 * np.sin(2 * math.pi * 0.25 * t)) * (0.75 + 0.25 * np.sin(2 * math.pi * 16.0 * t))
    out[:, 0] += cic * cic_mod * 1.1
    out[:, 1] += cic * cic_mod * 0.8

    # Warm felt-piano chord arpeggios (D major / B minor / G major / A major9 - nostalgic Makoto Shinkai palette)
    chords = [
        [293.66, 369.99, 440.00, 554.37, 587.33],  # Dmaj7
        [246.94, 369.99, 440.00, 493.88, 587.33],  # Bm7
        [196.00, 293.66, 369.99, 493.88, 587.33],  # Gmaj7
        [220.00, 329.63, 440.00, 493.88, 554.37],  # Aadd9
    ]
    bar_sec = 4.0
    for bar_i in range(int(total_sec / bar_sec) + 1):
        chord = chords[bar_i % len(chords)]
        base_t = bar_i * bar_sec
        for k, freq in enumerate(chord):
            nt = base_t + k * 0.58 + 0.25
            if nt >= total_sec - 0.5:
                continue
            ndur = min(3.8, total_sec - nt)
            ni = int(nt * SR)
            nn = int(ndur * SR)
            tt = np.arange(nn, dtype=np.float32) / SR
            env = np.exp(-tt * 0.95) * np.minimum(1.0, tt / 0.015)
            tone = (
                0.70 * np.sin(2 * math.pi * freq * tt)
                + 0.22 * np.sin(2 * math.pi * freq * 2.0 * tt) * np.exp(-tt * 1.8)
                + 0.06 * np.sin(2 * math.pi * freq * 3.0 * tt) * np.exp(-tt * 3.0)
            ) * env * 0.036
            pan = -0.35 + (k / 4.0) * 0.70
            ang = (pan + 1.0) * 0.25 * math.pi
            out[ni:ni + nn, 0] += tone * math.cos(ang)
            out[ni:ni + nn, 1] += tone * math.sin(ang)

    # Gentle fade in & fade out
    fi = int(1.2 * SR)
    fo = int(2.0 * SR)
    out[:fi] *= np.linspace(0, 1, fi, dtype=np.float32)[:, None]
    out[-fo:] *= np.linspace(1, 0, fo, dtype=np.float32)[:, None]
    return out


def compute_rms60(mono, total_sec, start_sec):
    """Return 60Hz RMS array over the whole film timeline for this line."""
    n_frames = int(math.ceil(total_sec * 60))
    rms = np.zeros(n_frames, dtype=np.float32)
    step = SR // 60
    start_f = int(round(start_sec * 60))
    n_line_f = int(math.ceil(len(mono) / step))
    for i in range(n_line_f):
        fi = start_f + i
        if 0 <= fi < n_frames:
            seg = mono[i * step:(i + 1) * step]
            if len(seg):
                rms[fi] = float(np.sqrt(np.mean(seg * seg)))
    return rms


def main():
    lines_meta = [
        ("v2_01_greet", "你回来啦！冰麦茶刚倒好，先坐下来喝一口吧。今天太阳这么好，我正好想换条夏天的裙子穿给你看！"),
        ("v2_02_dont_peek", "乖乖坐在这里等我一下下哦，不许偷看！"),
        ("v2_03_offscreen", "嗯……系带系好了，头发再稍微理一下……好啦，我要出来咯！"),
        ("v2_04_reveal", "久等啦！怎么样，这条裙子是不是特别配今天的晴天？"),
        ("v2_05_ending", "那走吧，趁着还没起风，陪我去海边走走，好不好？"),
    ]
    wavs = {}
    durs = {}
    for lid, _ in lines_meta:
        w = load_mono_48k(os.path.join(AUDIO_DIR, f"{lid}.wav"))
        wavs[lid] = w
        durs[lid] = round(len(w) / SR, 3)
        print(f"Loaded {lid}: {durs[lid]:.2f}s")

    # Build continuous cinematic beat schedule
    t = 0.0
    b_intro_read = (0.0, 1.50)
    t_greet_start = 1.50
    t_greet_end = round(t_greet_start + durs["v2_01_greet"], 3)
    # Inside greet: sip tea gently around 3.9s..5.5s (right after "先坐下来喝一口吧"), then lean in near end!
    t_sip_start = round(t_greet_start + min(2.4, durs["v2_01_greet"] * 0.30), 3)
    t_sip_end = round(t_sip_start + 1.85, 3)
    t_lean_start = round(t_sip_end + 0.15, 3)

    t_stand_start = round(t_greet_end + 0.35, 3)
    t_stand_end = round(t_stand_start + 1.05, 3)

    t_walk_away_start = t_stand_end
    t_walk_away_end = round(t_walk_away_start + 2.25, 3)

    t_peek_start = t_walk_away_end
    t_peek_voice_start = round(t_peek_start + 0.15, 3)
    t_peek_end = round(t_peek_voice_start + durs["v2_02_dont_peek"] + 0.30, 3)

    t_enter_door_start = t_peek_end
    t_enter_door_end = round(t_enter_door_start + 1.25, 3)

    t_offscreen_start = t_enter_door_end
    t_offscreen_voice_start = round(t_offscreen_start + 0.45, 3)
    t_offscreen_end = round(t_offscreen_voice_start + durs["v2_03_offscreen"] + 0.55, 3)

    t_walk_in_start = t_offscreen_end
    t_walk_in_end = round(t_walk_in_start + 2.35, 3)

    t_reveal_start = t_walk_in_end
    t_reveal_voice_start = round(t_reveal_start + 0.15, 3)
    t_reveal_end = round(t_reveal_voice_start + durs["v2_04_reveal"] + 0.55, 3)

    t_walk_seat_start = t_reveal_end
    t_walk_seat_end = round(t_walk_seat_start + 1.25, 3)

    t_sitdown_start = t_walk_seat_end
    t_sitdown_end = round(t_sitdown_start + 1.15, 3)

    t_ending_start = t_sitdown_end
    t_ending_voice_start = round(t_ending_start + 0.25, 3)
    total_sec = round(t_ending_voice_start + durs["v2_05_ending"] + 2.00, 3)

    print(f"Total V2 film duration: {total_sec:.2f}s")

    # Mix master stereo audio
    mix = synth_summer_bed(total_sec)

    # Voice placements with spatial realism
    # 1. Greet (seated center-left across table)
    add_stereo(mix, wavs["v2_01_greet"], t_greet_start, gain=0.95, pan=-0.05)
    # Ice clink right as she lifts the glass to sip
    add_stereo(mix, synth_ice_clink(), t_sip_start + 0.15, gain=0.65, pan=-0.12)

    # 2. Walk away soft sock footsteps (near center-right -> far right doorway)
    step_snd = synth_sock_step()
    n_away_steps = 6
    for i in range(n_away_steps):
        u = i / max(1, n_away_steps - 1)
        st = t_walk_away_start + 0.15 + u * (t_walk_away_end - t_walk_away_start - 0.35)
        add_stereo(mix, step_snd, st, gain=0.45 * (1.0 - 0.45 * u), pan=0.10 + 0.45 * u)

    # 3. Doorway peek ("乖乖坐在这里等我一下下哦，不许偷看！") - slightly right & slightly farther
    add_stereo(mix, wavs["v2_02_dont_peek"], t_peek_voice_start, gain=0.80, pan=0.45)

    # 4. Entering behind noren curtain
    curtain_snd = synth_curtain_rustle()
    add_stereo(mix, step_snd, t_enter_door_start + 0.15, gain=0.25, pan=0.55)
    add_stereo(mix, curtain_snd, t_enter_door_start + 0.28, gain=0.72, pan=0.55)
    add_stereo(mix, step_snd, t_enter_door_start + 0.55, gain=0.18, pan=0.60)

    # 5. Offscreen muffled voice behind doorway + fabric rustle + chime
    muffled = lowpass_1pole(wavs["v2_03_offscreen"], 1450.0)
    # Tiny room slap echo
    echo = np.zeros(len(muffled) + int(0.065 * SR), dtype=np.float32)
    echo[:len(muffled)] += muffled
    echo[int(0.065 * SR):] += muffled * 0.22
    add_stereo(mix, echo, t_offscreen_voice_start, gain=0.62, pan=0.58)
    add_stereo(mix, curtain_snd, t_offscreen_voice_start + 1.8, gain=0.35, pan=0.60)
    add_stereo(mix, synth_wind_chime(), t_offscreen_end - 1.35, gain=0.52, pan=-0.45)

    # 6. Curtain swish & walk back into sunlit midground tatami
    add_stereo(mix, curtain_snd, t_walk_in_start + 0.05, gain=0.75, pan=0.55)
    n_in_steps = 6
    for i in range(n_in_steps):
        u = i / max(1, n_in_steps - 1)
        st = t_walk_in_start + 0.22 + u * (t_walk_in_end - t_walk_in_start - 0.38)
        add_stereo(mix, step_snd, st, gain=0.24 + 0.24 * u, pan=0.52 - 0.28 * u)

    # 7. Outfit B reveal at midground tatami
    add_stereo(mix, wavs["v2_04_reveal"], t_reveal_voice_start, gain=0.90, pan=0.22)
    add_stereo(mix, curtain_snd * 0.65, t_reveal_start + 0.35, gain=0.42, pan=0.22)  # skirt twirl whoosh

    # 8. Walk back to table cushion & sit down
    for i in range(3):
        u = i / 2.0
        st = t_walk_seat_start + 0.12 + u * 0.85
        add_stereo(mix, step_snd, st, gain=0.42, pan=0.18 - 0.16 * u)
    add_stereo(mix, curtain_snd * 0.5, t_sitdown_start + 0.35, gain=0.32, pan=0.02)

    # 9. Closing seated line in Outfit B + gentle wind chime outro
    add_stereo(mix, wavs["v2_05_ending"], t_ending_voice_start, gain=0.96, pan=-0.04)
    add_stereo(mix, synth_wind_chime(), total_sec - 2.30, gain=0.45, pan=-0.42)

    # Soft limiter & write 16-bit PCM stereo WAV
    peak = float(np.max(np.abs(mix)))
    if peak > 0.94:
        mix = mix * (0.92 / peak)
    pcm = np.clip(mix * 32767.0, -32768, 32767).astype(np.int16)
    out_wav = os.path.join(BASE, "master_audio.wav")
    with wave.open(out_wav, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())
    print(f"Wrote {out_wav} ({os.path.getsize(out_wav)} bytes)")

    # Build combined 60Hz lip-sync RMS envelope (scaled to [0, 1])
    rms_all = np.zeros(int(math.ceil(total_sec * 60)), dtype=np.float32)
    for lid, st in [
        ("v2_01_greet", t_greet_start),
        ("v2_02_dont_peek", t_peek_voice_start),
        ("v2_03_offscreen", t_offscreen_voice_start),
        ("v2_04_reveal", t_reveal_voice_start),
        ("v2_05_ending", t_ending_voice_start),
    ]:
        rms_all = np.maximum(rms_all, compute_rms60(wavs[lid], total_sec, st))
    # Normalize RMS cleanly
    p95 = float(np.percentile(rms_all[rms_all > 0.005], 95)) if np.any(rms_all > 0.005) else 0.1
    rms_norm = [round(float(min(1.0, v / max(p95, 1e-4))), 3) for v in rms_all]

    timeline = {
        "totalSec": total_sec,
        "fps": 30,
        "beats": {
            "introRead": [b_intro_read[0], b_intro_read[1]],
            "greet": [t_greet_start, t_greet_end],
            "sipTea": [t_sip_start, t_sip_end],
            "leanIn": [t_lean_start, t_greet_end + 0.35],
            "standUp": [t_stand_start, t_stand_end],
            "walkAway": [t_walk_away_start, t_walk_away_end],
            "doorPeek": [t_peek_start, t_peek_end],
            "enterDoor": [t_enter_door_start, t_enter_door_end],
            "offscreen": [t_offscreen_start, t_offscreen_end],
            "walkIn": [t_walk_in_start, t_walk_in_end],
            "reveal": [t_reveal_start, t_reveal_end],
            "walkToSeat": [t_walk_seat_start, t_walk_seat_end],
            "sitDown": [t_sitdown_start, t_sitdown_end],
            "endingSeated": [t_ending_start, total_sec],
        },
        "subtitles": [
            {"id": "v2_01_greet", "start": t_greet_start, "end": t_greet_end, "text": lines_meta[0][1], "speaker": "小夏"},
            {"id": "v2_02_dont_peek", "start": t_peek_voice_start, "end": round(t_peek_voice_start + durs["v2_02_dont_peek"], 3), "text": lines_meta[1][1], "speaker": "小夏"},
            {"id": "v2_03_offscreen", "start": t_offscreen_voice_start, "end": round(t_offscreen_voice_start + durs["v2_03_offscreen"], 3), "text": lines_meta[2][1], "speaker": "小夏（门帘后）"},
            {"id": "v2_04_reveal", "start": t_reveal_voice_start, "end": round(t_reveal_voice_start + durs["v2_04_reveal"], 3), "text": lines_meta[3][1], "speaker": "小夏"},
            {"id": "v2_05_ending", "start": t_ending_voice_start, "end": round(t_ending_voice_start + durs["v2_05_ending"], 3), "text": lines_meta[4][1], "speaker": "小夏"},
        ],
        "rms60": rms_norm,
    }
    out_tl = os.path.join(BASE, "timeline.json")
    with open(out_tl, "w", encoding="utf-8") as f:
        json.dump(timeline, f, ensure_ascii=False, indent=2)
    print(f"Wrote {out_tl}")


if __name__ == "__main__":
    main()
