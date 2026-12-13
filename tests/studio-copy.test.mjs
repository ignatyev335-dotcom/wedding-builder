import assert from "node:assert/strict";
import test from "node:test";
import { studioCopy } from "../src/features/studio/studio-copy.ts";

test("only deliberate label overrides reach the real studio; old assistant defaults are ignored", () => {
  assert.deepEqual(studioCopy({ previewButtonText: "Предпросмотр", publishButtonText: "Оживить сайт",
    assistantTitle: "Old Assistant" }), {});
  assert.deepEqual(studioCopy({ previewButtonText: " Посмотреть ", publishButtonText: "Отправить гостям" }),
    { previewButtonText: "Посмотреть", publishButtonText: "Отправить гостям" });
  assert.deepEqual(studioCopy({ previewButtonText: [], publishButtonText: "   " }), {});
  assert.deepEqual(studioCopy(null), {});
});
