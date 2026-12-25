// What every figure on the field shares, whatever moves it: its meshes in one group with their paint, and calls that throw once it is removed.
import { Group } from 'three';
import { makeSkins, zonesOf } from './skins.mjs';

// Meshes in one group, with their paint waiting. `parts` are what figureMesh() and batFigure() give, `pieces` the assembler's, `paint` is
// { width, makeCanvas } as makeSkins() takes them.
export function paintedGroup(parts, look, pieces, paint) {
  const group = new Group(), skins = makeSkins({ ...paint, painted() { for (const part of parts) part.dress(skins.materialOf); } });
  group.add(...parts.map(({ mesh }) => mesh));
  skins.show(look, parts.flatMap(({ skins: names }) => names), zonesOf(pieces));
  return { group, skins, remove() { group.removeFromParent(); skins.remove(); for (const part of parts) part.remove(); } };
}

// A figure of what paintedGroup() gives: the calls that every figure has, and its own `calls`. Each of them throws on a figure already removed.
export function figureOf({ group, skins, remove }, calls = {}) {
  const all = { get group() { return group; }, finishPaint: () => skins.finish(), get painted() { return !skins.busy; }, remove }, figure = {};
  let gone = false;
  for (const [name, { get, value }] of Object.entries({ ...Object.getOwnPropertyDescriptors(all), ...Object.getOwnPropertyDescriptors(calls) })) {
    const call = (...given) => {
      if (gone) throw new Error(`This figure is removed: ${name} is not there any more`);
      gone = name === 'remove';
      return (get ?? value)(...given);
    };
    Object.defineProperty(figure, name, get ? { get: call, enumerable: true } : { value: call, enumerable: true });
  }
  return figure;
}
