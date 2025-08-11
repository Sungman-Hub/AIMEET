export function upsertById(list, item) {
  const i = list.findIndex(x => String(x.id) === String(item.id));
  if (i === -1) return [...list, item];
  const copy = list.slice();
  copy[i] = item;
  return copy;
}