import { HttpError } from '../http.js';

/** Ascending best lap, entities without one last. */
export const byBestLap = (a, b) => (a.bestLap || Infinity) - (b.bestLap || Infinity);

/** Ascending `key`. */
export const byNumber = (key) => (a, b) => a[key] - b[key];

/**
 * A page of `model` rows for a list query (`deleted`, `limit`, `offset`, `sortBy`, `sortOrder`).
 * Rows sort on a column, on a relation count (`counts`), or in memory with one of the `computed`
 * ascending comparators — which reads every row before cutting the page. `where` narrows the rows;
 * `shape` completes each row read (computed values the comparators sort on).
 *
 * @returns {{ page: object[], total: number, hasMore: boolean }}
 */
export async function listPage(
  model,
  query,
  { sortBy: defaultSort, include, counts, computed = {}, where: filter = {}, shape = (row) => row }
) {
  const { deleted, limit = '50', offset = '0', sortBy = defaultSort, sortOrder = 'asc' } = query;
  const where = { ...filter, deletedAt: deleted === 'true' ? { not: null } : null };
  const integer = (value, min, max) => {
    if (typeof value !== 'string' || !/^\d+$/.test(value) || Number(value) < min || Number(value) > max)
      throw new HttpError(400, 'Invalid pagination');
    return Number(value);
  };
  const start = integer(offset, 0, 2147483647);
  const size = integer(limit, 1, 1000);
  if (typeof sortBy !== 'string' || !['asc', 'desc'].includes(sortOrder))
    throw new HttpError(400, 'Invalid sort parameters');
  const compare = Object.hasOwn(computed, sortBy) ? computed[sortBy] : null;
  if (!compare && !counts.includes(sortBy) && model.fields && !Object.keys(model.fields).includes(sortBy))
    throw new HttpError(400, 'Invalid sort field');
  const orderBy = counts.includes(sortBy) ? { [sortBy]: { _count: sortOrder } } : { [sortBy]: sortOrder };

  const [rows, total] = await Promise.all([
    model.findMany({
      where,
      include,
      ...(compare ? {} : { orderBy: sortBy === 'id' ? orderBy : [orderBy, { id: 'asc' }], skip: start, take: size }),
    }),
    model.count({ where }),
  ]);
  const direction = sortOrder === 'asc' ? 1 : -1;
  const shaped = rows.map(shape);
  const page = compare
    ? shaped
        .sort((a, b) => direction * compare(a, b) || String(a.id).localeCompare(String(b.id)))
        .slice(start, start + size)
    : shaped;
  return { page, total, hasMore: start + size < total };
}
