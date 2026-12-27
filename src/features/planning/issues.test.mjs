import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import arrange from "./issues/arrange.json" with { type: "json" };
import { articles } from "./catalog.ts";
import { findArticles } from "./article-search.ts";

test("published issues have distinct addresses, complete copy and navigable topics", () => {
  const slugs = new Set();
  const titles = new Set();
  for (const article of articles) {
    const { slug, title, sections, topic, intro, lead, published } = article;
    assert.match(slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.ok(!slugs.has(slug), slug);
    if (topic === "История и обычаи") {
      assert.ok(article.research?.length, slug);
      for (const url of article.research) assert.equal(new URL(url).protocol, "https:", slug);
    }
    slugs.add(slug);
    const key = title.toLowerCase().replace(/[^\p{L}\d]/gu, "");
    assert.ok(!titles.has(key), title);
    titles.add(key);
    assert.match(published, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok([title, topic, intro, lead].every(s => s.trim()), slug);
    assert.ok(intro.length <= 220 && intro !== lead, slug);
    assert.ok(sections.length > 0, slug);
    const headings = sections.map(s => s.title).filter(Boolean);
    assert.equal(new Set(headings).size, headings.length, slug);
    for (const section of sections) {
      assert.ok(section.paragraphs.length, slug);
      assert.ok(section.paragraphs.every(p => p.trim()), slug);
    }
  }
  const { topics } = findArticles(articles, {});
  for (const topic of topics) {
    const { pages } = findArticles(articles, { topic });
    const results = Array.from({ length: pages }, (_, i) =>
      findArticles(articles, { topic, page: String(i + 1) }).items).flat();
    assert.deepEqual(results, articles.filter(a => a.topic === topic));
  }
});

test("each illustrated story has its own local cover and an image in the text", () => {
  const covers = new Set();
  const allPhotos = new Set();
  for (const { slug, image, sections } of articles) {
    assert.ok(image?.alt.trim() && existsSync("public" + image.src), slug);
    assert.ok(!covers.has(image.src), slug);
    covers.add(image.src);
    const photos = sections.flatMap(s => s.photo ? [s.photo] : []);
    assert.equal(new Set(photos.map(p => p.src)).size, photos.length, slug);
    for (const p of photos) {
      assert.ok(p.alt.trim() && existsSync("public" + p.src), slug);
      assert.ok(!allPhotos.has(p.src), slug);
      allPhotos.add(p.src);
    }
    assert.ok(sections.some(section => section.photo?.src === image.src), slug);
  }
});

test("cover is independent of the order of the story photographs", () => {
  const story = articles.find(item => item.slug === "eda-na-svadebnuyu-progulku");
  const frames = story.sections.flatMap(s => s.photo ? [s.photo.src] : []);
  assert.equal(frames.length, 2);
  assert.equal(story.image.src, frames[1]);
});

test("story captions follow their photographs and historical illustrations stay labelled", () => {
  const ferry = articles.find(item => item.slug === "parom");
  const frame = ferry.sections.find(section => section.photo);
  const source = arrange.find(item => item.slug === ferry.slug);
  assert.ok(source.shots[0].caption?.trim());
  assert.equal(frame.photo.caption, source.shots[0].caption);
  assert.deepEqual(frame.photo, ferry.image);
  for (const story of articles.filter(item => item.topic === "История и обычаи")) {
    for (const { photo } of story.sections) {
      if (photo) assert.match(photo.caption, /реконструкция, не архивный снимок/, story.slug);
    }
  }
});

test("the linen comparison follows the fabric detail and remains the catalogue cover", () => {
  const story = articles.find(item => item.slug === "monocvet");
  const photos = story.sections.map(section => section.photo).filter(Boolean);
  assert.equal(photos.length, 2);
  assert.match(photos[0].src, /\/frames\//);
  assert.equal(photos[1].src, "/articles/velvet-and-linen.webp");
  assert.deepEqual(story.image, photos[1]);
  assert.match(photos[1].caption, /Слева.*[сС]права/);
  assert.doesNotMatch(photos[1].caption, /с помощью ИИ/);
});
