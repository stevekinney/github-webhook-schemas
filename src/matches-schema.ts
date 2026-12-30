import type { z } from 'zod';

// A guard narrows the original value. A parser can supply defaults, including
// inside a nested repository, but those fields are absent on the original.
function hasParsedFields(value: unknown, parsed: unknown): boolean {
  if (Object.is(value, parsed)) return true;
  if (!value || typeof value !== 'object' || !parsed || typeof parsed !== 'object') {
    return false;
  }
  for (const [key, field] of Object.entries(parsed)) {
    if (!hasParsedFields(Reflect.get(value, key), field)) return false;
  }
  return true;
}

export function matchesSchema(schema: z.ZodType, value: unknown): boolean {
  const result = schema.safeParse(value);
  return result.success && hasParsedFields(value, result.data);
}
