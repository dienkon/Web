export function grid(...dimensions) {
  return dimensions.reduce(
    (rows, values) => rows.flatMap((row) => values.map((v) => [...row, v])),
    [[]],
  );
}
export const fmt = (x) => Number(x.toPrecision(5)).toString();
export function example(group, title, detail, values, tab, action, radio) {
  return { group, title, detail, values, tab, action, radio };
}
