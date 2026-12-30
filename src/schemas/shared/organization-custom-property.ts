/**
 * Auto-generated Zod schema for OrganizationCustomProperty
 * DO NOT MODIFY - regenerate with: bun run generate:schemas
 */

import type { OrganizationCustomProperty as OrganizationCustomPropertyOctokit } from '@octokit/webhooks-types';
import { z } from 'zod';

import { matchesSchema } from '../../matches-schema.js';

export const OrganizationCustomPropertySchema = z.object({
  property_name: z.string(),
  value_type: z.union([z.literal('string'), z.literal('single_select')]),
  required: z.union([z.literal(false), z.literal(true)]).optional(),
  default_value: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  allowed_values: z.array(z.string()).nullable().optional(),
  values_editable_by: z
    .union([z.literal('org_actors'), z.literal('org_and_repo_actors')])
    .nullable()
    .optional(),
}) satisfies z.ZodType<OrganizationCustomPropertyOctokit>;

export type OrganizationCustomProperty = OrganizationCustomPropertyOctokit;

export function isOrganizationCustomProperty(
  value: unknown,
): value is OrganizationCustomProperty {
  return matchesSchema(OrganizationCustomPropertySchema, value);
}
