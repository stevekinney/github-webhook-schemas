/**
 * Auto-generated Zod schema for CustomPropertyValue
 * DO NOT MODIFY - regenerate with: bun run generate:schemas
 */

import type { CustomPropertyValue as CustomPropertyValueOctokit } from '@octokit/webhooks-types';
import { z } from 'zod';

import { matchesSchema } from '../../matches-schema.js';

export const CustomPropertyValueSchema = z.object({
  property_name: z.string(),
  value: z.union([z.string(), z.array(z.string())]).nullable(),
}) satisfies z.ZodType<CustomPropertyValueOctokit>;

export type CustomPropertyValue = CustomPropertyValueOctokit;

export function isCustomPropertyValue(value: unknown): value is CustomPropertyValue {
  return matchesSchema(CustomPropertyValueSchema, value);
}
