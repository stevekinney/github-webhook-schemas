/**
 * Auto-generated Zod schema for CheckRunCompletedEvent
 * DO NOT MODIFY - regenerate with: bun run generate:schemas
 */

import type { CheckRunCompletedEvent as CheckRunCompletedEventOctokit } from '@octokit/webhooks-types';
import { z } from 'zod';

import { matchesSchema } from '../matches-schema.js';
import {
  AppSchema,
  CheckRunDeploymentSchema,
  CheckRunPullRequestSchema,
  InstallationLiteSchema,
  OrganizationSchema,
  RepositorySchema,
  UserSchema,
} from './shared/index.js';

export const CheckRunCompletedEventSchema = z.object({
  action: z.literal('completed'),
  check_run: z.object({
    id: z.number(),
    node_id: z.string().optional(),
    head_sha: z.string(),
    external_id: z.string(),
    url: z.string(),
    html_url: z.string(),
    details_url: z.string().optional(),
    status: z.literal('completed'),
    conclusion: z
      .union([
        z.literal('success'),
        z.literal('failure'),
        z.literal('neutral'),
        z.literal('cancelled'),
        z.literal('timed_out'),
        z.literal('action_required'),
        z.literal('stale'),
        z.literal('skipped'),
      ])
      .nullable(),
    started_at: z.string(),
    completed_at: z.string(),
    output: z.object({
      title: z.string().nullable().optional(),
      summary: z.string().nullable(),
      text: z.string().nullable(),
      annotations_count: z.number(),
      annotations_url: z.string(),
    }),
    name: z.string(),
    check_suite: z.object({
      id: z.number(),
      node_id: z.string().optional(),
      head_branch: z.string().nullable(),
      head_sha: z.string(),
      status: z.union([
        z.literal('completed'),
        z.literal('in_progress'),
        z.literal('queued'),
      ]),
      conclusion: z
        .union([
          z.literal('success'),
          z.literal('failure'),
          z.literal('neutral'),
          z.literal('cancelled'),
          z.literal('timed_out'),
          z.literal('action_required'),
          z.literal('stale'),
        ])
        .nullable(),
      url: z.string(),
      before: z.string().nullable(),
      after: z.string().nullable(),
      pull_requests: z.array(CheckRunPullRequestSchema),
      deployment: CheckRunDeploymentSchema.optional(),
      app: AppSchema,
      created_at: z.string(),
      updated_at: z.string(),
    }),
    app: AppSchema,
    pull_requests: z.array(CheckRunPullRequestSchema),
    deployment: CheckRunDeploymentSchema.optional(),
  }),
  requested_action: z
    .object({
      identifier: z.string().optional(),
    })
    .nullable()
    .optional(),
  repository: RepositorySchema,
  sender: UserSchema,
  installation: InstallationLiteSchema.optional(),
  organization: OrganizationSchema.optional(),
}) satisfies z.ZodType<CheckRunCompletedEventOctokit>;

export type CheckRunCompletedEvent = CheckRunCompletedEventOctokit;

export function isCheckRunCompletedEvent(
  value: unknown,
): value is CheckRunCompletedEvent {
  return matchesSchema(CheckRunCompletedEventSchema, value);
}
