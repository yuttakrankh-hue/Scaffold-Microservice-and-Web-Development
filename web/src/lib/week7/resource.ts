export type Resource = {
  id: string;
  code: string;
  name: string;
  isActive: boolean;
  price: number;
};

function isResource(value: unknown): value is Resource {
  if (typeof value !== 'object' || value === null) return false;

  const row = value as Record<string, unknown>;
  return (
    typeof row.id === 'string' &&
    typeof row.code === 'string' &&
    typeof row.name === 'string' &&
    typeof row.isActive === 'boolean' &&
    typeof row.price === 'number'
  );
}

export function isResourceList(value: unknown): value is Resource[] {
  return Array.isArray(value) && value.every(isResource);
}
