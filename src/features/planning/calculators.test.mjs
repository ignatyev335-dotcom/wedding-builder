import assert from "node:assert/strict";
import test from "node:test";
import { harmonies, cake, catering, schedule, seating, shuttles, venues, payments, photos, moveRow } from "./calculators.ts";

test("Площадки: минимум по кухне, обслуживание с него, аренда и вместимость", () => {
  const { offers, best } = venues({ guests: "20", "menu:0": "1000", "seats:0": "19",
    "menu:1": "2000", "minimum:1": "50000", "service:1": "10", "rent:1": "2000" });
  assert.equal(offers[0].fits, false);
  assert.equal(offers[1].total, 57000);
  assert.equal(best.total, 57000);
  assert.equal(venues({ guests: "15" }).best, undefined);
});

test("Платежи идут по сроку, переплата не закрывает другие долги", () => {
  const data = payments({ rows: "3", "cost:0": "200", "paid:0": "300", "cost:1": "150",
    "cost:2": "100", "date:2": "2028-01-03", "date:1": "2028-02-01" });
  assert.equal(data.due, 250);
  assert.equal(data.over, 100);
  assert.deepEqual(data.open.map(item => item.id), [2, 1]);
});

test("Рассадка: компании вместе, без потери мест и без переполнения", () => {
  const result = seating({ guests: "19", seats: "8", rows: "3", "size:0": "5", "size:1": "5", "size:2": "5" });
  assert.deepEqual(result.tables.map(t => t.count), [7, 6, 6]);
  assert.deepEqual(result.tables.flatMap(t => t.groups), [0, 1, 2]);
  assert.ok(seating({ guests: "8", seats: "6", rows: "1", "size:0": "7" }).warning);
  assert.ok(seating({ guests: "6", seats: "8", rows: "1", "size:0": "7" }).warning);
  assert.equal(seating({ guests: "8", seats: "0" }).tables.length, 0);
});

test("После полуночи время не обнуляет остаток программы, пауза только между событиями", () => {
  const input = { start: "23:50", rows: "2", "minutes:0": "30", "gap:0": "10", "minutes:1": "20" };
  assert.equal(schedule(input).events[1].start, "00:30 (+1)");
  assert.equal(schedule(input).end, "00:50 (+1)");
  assert.equal(schedule({ ...input, start: "" }).end, "");
  assert.equal(schedule({ ...input, "minutes:0": "" }).end, "");
  const v = moveRow(input, ["minutes", "gap"], 0, 1);
  assert.equal(v["minutes:0"], "20");
  assert.equal(v["gap:1"], "10");
});

test("Трансфер: отдельно округляем рейсы туда и обратно, не делим на ноль", () => {
  const v = { guests: "18", back: "12", seats: "16", rate: "1000" };
  assert.equal(shuttles(v).cost, 3000);
  assert.equal(shuttles({ ...v, seats: "" }).cost, 0);
});

test("Торт: запас до округления, минимальный вес, шаг заказа и стоимость", () => {
  assert.equal(cake({ guests: "23", grams: "150", reserve: "10", step: "500", price: "2300" }).cost, 9200);
  assert.equal(cake({ guests: "10", grams: "100", minimum: "2500", step: "500" }).weight, 2500);
  assert.equal(cake({ guests: "10", grams: "0" }).weight, 0);
});

test("Меню: целые блюда по каждой категории, можно исключить горячее", () => {
  const data = catering({ guests: "11", "portion:0": "100", "dish:0": "500", "portion:2": "0" });
  assert.equal(data.items[0].count, 3);
  assert.equal(data.items[2].count, 0);
  assert.equal(catering({ guests: "11", "dish:0": "" }).invalid, true);
});

test("В список фотографу попадают только отмеченные сюжеты и свои пожелания", () => {
  assert.deepEqual(photos({}), []);
  assert.equal(photos({ "shot:0": "yes", "shot:1": "", "own:0": "С бабушкой" }).length, 2);
});

test("Сочетания сохраняют выбранный оттенок, включая чёрный и белый", () => {
  for (const base of ["#000000", "#FFFFFF", "#c31765", "#888888"]) {
    const variants = harmonies(base);
    assert.equal(new Set(variants.map(v => v.colors.join())).size, 4);
    for (const { colors } of variants) {
      assert.equal(colors[2], base);
      assert.equal(colors.length, 5);
      assert.ok(colors.every(hex => /^#[0-9a-f]{6}$/i.test(hex)));
    }
  }
});

test("Назначения столов сохраняют компании и выявляют конфликт", () => {
  const v = { guests: "13", seats: "7", rows: "2", "size:0": "4", "size:1": "4", "table:0": "2" };
  assert.deepEqual(seating(v).tables[1].groups, [0]);
  assert.match(seating({ ...v, "table:1": "2" }).warning, /мест/);
  assert.equal(seating({ ...v, "table:1": "3" }).tables.length, 3);
});
