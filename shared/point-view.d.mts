export function pointForClient<T extends Record<string, unknown>>(point: T): Omit<T, 'ownerId'>;
