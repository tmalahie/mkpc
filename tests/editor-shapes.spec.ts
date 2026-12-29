import { test, expect } from '@playwright/test';
import { readFileSync } from 'fs';
import { join } from 'path';

const { shapeTypes, ...shapes } = require('../scripts/editor-shapes.js?reload=1');

// What the shape functions of the complete-mode editor returned before they were gathered in
// scripts/editor-shapes.js, recorded by running the editor.js of a0d0f8cb on a stub DOM. The
// shapes include the fields added by some tools, degenerate shapes and images of any proportions.
type Case = { op: string; shape: any; args: any[]; result: any };
const cases: Case[] = JSON.parse(readFileSync(join(__dirname, 'fixtures/editor-shapes.json'), 'utf8'));

const copy = (value: any) => JSON.parse(JSON.stringify(value));
const inPlace = (fn: (shape: any, ...args: any[]) => void) => (shape: any, args: any[]) => {
  fn(shape, ...args);
  return shape;
};
const ops: Record<string, (shape: any, args: any[]) => any> = {
  rotate: inPlace(shapes.rotateShape),
  flip: inPlace(shapes.flipShape),
  rescale: inPlace(shapes.rescaleShape),
  centerOn: inPlace((shape, point) => shapeTypes[shape.type].centerOn(shape, point)),
  move: (shape, args) => Object.assign({}, shape, shapeTypes[shape.type].translate(shape, ...args)),
  toData: (shape) => shapes.shapeToData(shape),
  fromData: (shape) => shapes.dataToShape(shapes.shapeToData(shape)),
  svg: (shape) => shapeTypes[shape.type].attributes(shape),
};

for (const op of Object.keys(ops)) {
  test(`shapes: ${op} gives the same result as before`, () => {
    const opCases = cases.filter((c) => c.op === op);
    expect(new Set(opCases.map((c) => c.shape.type))).toEqual(new Set(['rectangle', 'polygon', 'circle']));
    for (const { shape, args, result } of opCases)
      expect(copy(ops[op](copy(shape), copy(args))), JSON.stringify({ shape, args })).toEqual(result);
  });
}

test('shapes: dragging does not modify the shape', () => {
  for (const { shape, args } of cases.filter((c) => c.op === 'move')) {
    const dragged = copy(shape);
    shapeTypes[shape.type].translate(dragged, ...args);
    expect(dragged).toEqual(shape);
  }
});

test('shapes: geometry is an independent copy without the fields of the tool', () => {
  for (const { shape } of cases.filter((c) => c.op === 'toData')) {
    const original = copy(shape);
    const { z, dir, theta, ...expected } = original;
    const geometry = shapeTypes[shape.type].geometry(original);
    expect(geometry).toEqual(expected);
    for (const point of geometry.points || [geometry]) point.x++;
    expect(original).toEqual(shape);
  }
  const insideOut = { type: 'rectangle', x: 5, y: 10, w: -1, h: 30 };
  expect(shapeTypes.rectangle.geometry(insideOut)).toEqual({ type: 'rectangle', x: 4, y: 10, w: 1, h: 30 });
});

test('shapes: the transforms ignore boxes, whose size depends on the tool', () => {
  const box = { type: 'box', x: 10, y: 20, w: 8, h: 8 };
  const size = { w: 600, h: 400 };
  const unchanged = copy(box);
  shapes.rotateShape(box, size, 90);
  shapes.flipShape(box, size, { coord: 'x', size: 'w' });
  shapes.rescaleShape(box, { x: 2, y: 2 });
  expect(box).toEqual(unchanged);
  expect(shapes.shapeToData(box)).toBeUndefined();
});
