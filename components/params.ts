export type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export function one(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value)?.trim().slice(0, 100) ?? "";
}

/** Номер из адреса или формы. Всё, что не похоже на номер, превращается в null */
export function toId(value: unknown) {
  return typeof value === "string" && /^[1-9]\d{0,8}$/.test(value) ? Number(value) : null;
}

export function toPage(value: string | string[] | undefined) {
  const page = toId(one(value));
  return page && page <= 100_000 ? page : 1;
}
