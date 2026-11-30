export const PAGE_SIZE = 12;
export const RECENT_LIMIT = 5;

export function namePattern(query) {
  return query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function pageResult(items, total, page) {
  return {
    items,
    total,
    page,
    pageSize: PAGE_SIZE,
    pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  };
}

export function summarize(states, mediums, recent) {
  const byState = { Boceto: 0, 'En proceso': 0, Terminado: 0 };
  for (const { _id, count } of states) {
    if (Object.hasOwn(byState, _id)) byState[_id] = count;
  }
  return {
    total: states.reduce((acc, row) => acc + row.count, 0),
    byState,
    byMedium: mediums,
    recent: recent.map(({ _id, title, state, createdAt }) => ({
      id: String(_id),
      title,
      state,
      createdAt,
    })),
  };
}
