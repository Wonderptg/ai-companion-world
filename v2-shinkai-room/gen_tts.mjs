import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const OUT = '/Users/wonder/.gemini/antigravity/brain/01c3f263-6faf-40e6-808b-dc6d513dcf86/scratch/shinkai-room-v2/audio';
const V1_AUDIO = '/Users/wonder/.gemini/antigravity/brain/01c3f263-6faf-40e6-808b-dc6d513dcf86/scratch/shinkai-room-film/audio';
fs.mkdirSync(OUT, { recursive: true });

const apiKey = fs.readFileSync(path.join(os.homedir(), '.config/xiaolin-course/mimo.key'), 'utf8').trim();

async function synthLine(id, text, styleHint) {
  const outWav = path.join(OUT, `${id}.wav`);
  const body = {
    model: 'mimo-v2.5-tts',
    messages: [
      { role: 'user', content: `请用温柔自然、元气亲切的少女日常口吻朗读下面这句台词，带一点夏日午后的轻快笑意：${styleHint}` },
      { role: 'assistant', content: text }
    ],
    audio: { format: 'wav', voice: '冰糖' }
  };
  const res = await fetch('https://api.xiaomimimo.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'api-key': apiKey
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(25000)
  });
  if (!res.ok) {
    const errTxt = await res.text();
    throw new Error(`MiMo TTS HTTP ${res.status}: ${errTxt}`);
  }
  const data = await res.json();
  const b64 = data?.choices?.[0]?.message?.audio?.data;
  if (!b64) throw new Error('No audio data in response: ' + JSON.stringify(data).slice(0, 300));
  const buf = Buffer.from(b64, 'base64');
  fs.writeFileSync(outWav, buf);
  console.log(`Saved ${outWav} (${buf.length} bytes)`);
  return outWav;
}

const newLines = [
  {
    id: 'v2_01_greet',
    text: '你回来啦！冰麦茶刚倒好，先坐下来喝一口吧。今天太阳这么好，我正好想换条夏天的裙子穿给你看！',
    hint: '坐在夏日日式木桌对面，温柔迎你回来并开心分享'
  },
  {
    id: 'v2_02_dont_peek',
    text: '乖乖坐在这里等我一下下哦，不许偷看！',
    hint: '走到门帘口回头俏皮嘱咐、带一点小得意和甜笑'
  }
];

for (const l of newLines) {
  try {
    await synthLine(l.id, l.text, l.hint);
  } catch (e) {
    console.error(`Failed ${l.id}:`, e.message);
    process.exitCode = 1;
  }
}

// Copy reusable V1 lines into V2 audio dir
for (const [src, dst] of [
  ['l03_offscreen.wav', 'v2_03_offscreen.wav'],
  ['l04_reveal.wav', 'v2_04_reveal.wav'],
  ['l05_ending.wav', 'v2_05_ending.wav'],
]) {
  fs.copyFileSync(path.join(V1_AUDIO, src), path.join(OUT, dst));
  console.log(`Copied ${src} -> ${dst}`);
}
