import type {
  CheckSuiteCompletedEvent as OctokitCompleted,
  WebhookEventMap as OctokitEventMap,
} from '@octokit/webhooks-types';

export { emitterEventNames as eventTypes } from '@octokit/webhooks';
export type { WebhookEventName, WebhookEvents } from '@octokit/webhooks-types';

// Actions sends skipped for completed suites, even though Octokit 7.6.1
// includes it only on individual check runs.
export type CheckSuiteCompletedEvent = Omit<OctokitCompleted, 'check_suite'> & {
  check_suite: Omit<OctokitCompleted['check_suite'], 'conclusion'> & {
    conclusion: OctokitCompleted['check_suite']['conclusion'] | 'skipped';
  };
};

export type WebhookEventMap = Omit<OctokitEventMap, 'check_suite'> & {
  check_suite:
    Exclude<OctokitEventMap['check_suite'], OctokitCompleted> | CheckSuiteCompletedEvent;
};
export type WebhookEvent = WebhookEventMap[keyof WebhookEventMap];
