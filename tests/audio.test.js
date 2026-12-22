
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { onDemandCourses, getOnDemandCourse } from '../js/data/on-demand.js';

test('Alla ljudlektioner pekar på lokala, giltiga WAV-filer', async () => {
  for (const lesson of onDemandCourses.flatMap((course) => course.lessons)) {
    assert.match(lesson.audio, /^assets\/lessons\/[a-z-]+\.wav$/);
    const audio = await readFile(new URL(`../${lesson.audio}`, import.meta.url));
    assert.equal(audio.toString('ascii', 0, 4), 'RIFF');
    assert.equal(audio.toString('ascii', 8, 12), 'WAVE');
    assert.equal(audio.readUInt32LE(4) + 8, audio.length);
    assert.ok(audio.length > 44);
    assert.ok(lesson.narration.trim());
    assert.ok(lesson.text.trim());
  }
});

test('Gemensam kursuppslagning hittar rätt kurs och hanterar saknade id', () => {
  for (const course of onDemandCourses) {
    assert.equal(getOnDemandCourse(course.id), course);
    assert.equal(course.lessons[0].preview, true);
    assert.ok(course.lessons.some((lesson) => !lesson.preview));
  }
  assert.equal(getOnDemandCourse('saknad-kurs'), undefined);
});
