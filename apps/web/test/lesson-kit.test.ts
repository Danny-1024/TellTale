import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
type Course = {
  id: string;
  title: string;
  titleEn: string;
  topic: string;
  topicEn: string;
  grade: string;
  plan: string[];
  question: string;
  minutes: number;
  paper: string[];
  words: { en: string; zh: string; example: string }[];
  lines: { en: string; zh: string; audio: string }[];
  rights: string;
  image: string;
};
const file = (name: string) => readFileSync(new URL('../public' + name, import.meta.url));
const courses = JSON.parse(file('/offline/lessons.json').toString()) as Course[];
const ids = Array.from({ length: 8 }, (_, i) =>
  ['L', 'M', 'H'].map((band) => 'W0' + (i + 1) + '-' + band),
).flat();
test('每周三档，合计 24 个不同故事、教案和纸卡', () => {
  assert.deepEqual(
    courses.map((x) => x.id),
    ids,
  );
  for (const key of ['title', 'titleEn'] as const)
    assert.equal(new Set(courses.map((x) => x[key])).size, 24);
  assert.equal(new Set(courses.map((x) => x.topic)).size, 8);
  for (const [i, c] of courses.entries()) {
    const level = i % 3;
    assert.equal(c.lines.length, level + 3, c.id);
    assert.equal(c.grade, ['1–2', '3–4', '5–6'][level]);
    assert.equal(c.plan.length, 6);
    assert.equal(c.minutes, 20 + level * 5);
    assert.equal(
      c.plan.reduce((v, p) => v + parseInt(p, 10), 0),
      c.minutes,
    );
    assert.ok(c.plan[1]!.includes(c.question));
    assert.ok(c.paper.join('').includes('复测'));
    assert.ok(c.topicEn && c.topic && c.topic === courses[i - level]!.topic);
    for (const { en, zh } of c.lines) {
      assert.match(zh, /\p{Script=Han}/u);
      assert.match(en, /^[a-z ,.!?]+$/i);
      assert.ok(en.split(/\s+/).length <= 8 + 4 * level, c.id);
    }
  }
});
test('120 张词卡关联原句，三题可唯一判分，填空可还原', () => {
  for (const c of courses) {
    assert.equal(c.words.length, 5);
    for (const key of ['en', 'zh'] as const)
      assert.equal(new Set(c.words.map((w) => w[key].toLowerCase())).size, 5);
    for (const { en, zh, example } of c.words) {
      assert.match(en, /^[a-z]+$/);
      assert.match(zh, /\p{Script=Han}/u);
      assert.ok(c.lines.some((line) => line.en === example));
      assert.equal(
        example
          .toLowerCase()
          .match(/[a-z]+/g)
          ?.filter((s) => s === en).length,
        1,
        example,
      );
    }
    const opts = c.words.slice(0, 3);
    const target = opts[2]!;
    const blank = target.example
      .toLowerCase()
      .replace(new RegExp('\\b' + target.en + '\\b'), '____');
    assert.ok(blank.includes('____'));
    assert.deepEqual(
      opts.filter((w) => blank.replace('____', w.en) === target.example.toLowerCase()),
      [target],
    );
  }
});
test('离线示范包逐句独立音频，八张自包含插图，须注明内测使用边界', () => {
  const mp3 = new Set<string>(),
    images = new Set<string>();
  for (const c of courses) {
    assert.match(c.rights, /CMU Flite 2\.2（cmu_us_slt）/);
    assert.doesNotMatch(c.rights, /Samantha/);
    assert.equal(c.image, '/offline/' + c.id.slice(0, 3) + '.svg');
    const svg = file(c.image).toString();
    assert.match(svg, /^<svg/);
    assert.doesNotMatch(svg, /href|script|foreignObject|url\(|onload/i);
    images.add(svg);
    for (const [i, l] of c.lines.entries()) {
      assert.equal(l.audio, '/offline/' + c.id + '-' + (i + 1) + '.mp3');
      const sound = file(l.audio);
      assert.ok(sound.length > 3000 && sound.length < 200000);
      assert.equal(sound.subarray(0, 3).toString(), 'ID3');
      mp3.add(createHash('sha256').update(sound).digest('hex'));
    }
  }
  assert.equal(mp3.size, 96);
  assert.equal(images.size, 8);
});
