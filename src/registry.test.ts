import { describe, expect, expectTypeOf, it } from 'bun:test';

import {
  createCheckSuiteCompletedEvent,
  createPullRequestClosedEvent,
  createPullRequestOpenedEvent,
  createPushEvent,
} from './fixtures/index.js';
import {
  createGithubWebhookRouter,
  isWebhookEvent,
  isWebhookEventName,
  schemas,
  type WebhookEventMap,
  type WebhookRouteEvent,
  type WebhookRouter,
} from './registry.js';
import {
  isCheckSuiteCompletedEvent,
  isPullRequestOpenedEvent,
  isRepository,
} from './schemas/index.js';

describe('registry', () => {
  it('normalizes missing repository properties on personal repositories, including nested pull request repositories', () => {
    const event = createPullRequestOpenedEvent();
    event.pull_request.head.repo = event.repository;
    const payload: unknown = JSON.parse(
      JSON.stringify(event, (key, value: unknown) =>
        key === 'custom_properties' ? undefined : value,
      ),
    );
    expect(isPullRequestOpenedEvent(payload)).toBe(false);
    expect(isWebhookEvent(payload)).toBe(false);
    const parsed = schemas.get('pull_request').parse(payload);
    expect(isPullRequestOpenedEvent(parsed)).toBe(true);
    expect(isWebhookEvent(parsed)).toBe(true);
    expect(parsed.repository.custom_properties).toEqual({});
    expect(parsed.pull_request.base.repo.custom_properties).toEqual({});
    expect(parsed.pull_request.head.repo?.custom_properties).toEqual({});
  });

  it('routes skipped check suites without accepting unknown conclusions', () => {
    const payload = createCheckSuiteCompletedEvent({
      check_suite: { conclusion: 'skipped' },
    });
    const conclusions: unknown[] = [];
    const route = createGithubWebhookRouter({
      checkSuiteCompleted(value) {
        conclusions.push(value.check_suite.conclusion);
      },
    });
    route(payload);
    expect(conclusions).toEqual(['skipped']);
    expect(isCheckSuiteCompletedEvent(payload)).toBe(true);
    expect(isWebhookEvent(payload)).toBe(true);
    const malformed = {
      ...payload,
      check_suite: { ...payload.check_suite, conclusion: 'unknown' },
    };
    expect(schemas.get('check_suite').safeParse(malformed).success).toBe(false);
  });

  it('accepts check suites without custom properties but rejects malformed values', () => {
    const event = createCheckSuiteCompletedEvent();
    const { custom_properties: properties, ...repository } = event.repository;
    expect(isRepository(repository)).toBe(false);
    const schema = schemas.get('check_suite');
    expect(schema.parse({ ...event, repository }).repository.custom_properties).toEqual(
      {},
    );
    expect(
      schema.safeParse({
        ...event,
        repository: { ...repository, custom_properties: { ...properties, bad: 123 } },
      }).success,
    ).toBe(false);
  });

  it('resolves event schemas by name', () => {
    const schema = schemas.get('push');
    const result = schema.safeParse(createPushEvent());
    expect(result.success).toBe(true);
  });

  it('validates webhook event names', () => {
    expect(isWebhookEventName('push')).toBe(true);
    expect(isWebhookEventName('not-a-real-event')).toBe(false);
  });

  it('detects webhook events', () => {
    const fixture = createPushEvent();
    expect(isWebhookEvent(fixture)).toBe(true);
    expect(isWebhookEvent({})).toBe(false);
  });
});

describe('createGithubWebhookRouter', () => {
  describe('config-object style', () => {
    it('routes a payload to a base-event handler', () => {
      const event = createPushEvent();
      const calls: string[] = [];
      const router = createGithubWebhookRouter({
        push: (event) => {
          calls.push(event.repository.full_name);
        },
      });

      router(event);
      expect(calls).toEqual([event.repository.full_name]);
    });

    it('routes a payload to an action-specific handler', () => {
      const calls: string[] = [];
      const router = createGithubWebhookRouter({
        pullRequestOpened: (event) => {
          calls.push(event.action);
        },
        pullRequestClosed: (event) => {
          calls.push(event.action);
        },
      });

      router(createPullRequestOpenedEvent());
      expect(calls).toEqual(['opened']);
    });

    it('fires action-specific handlers before base-event handlers', () => {
      const calls: string[] = [];
      const router = createGithubWebhookRouter({
        pullRequest: () => {
          calls.push('base');
        },
        pullRequestOpened: () => {
          calls.push('opened');
        },
      });

      router(createPullRequestOpenedEvent());
      expect(calls).toEqual(['opened', 'base']);
    });

    it('does nothing when no handler matches', () => {
      const router = createGithubWebhookRouter({
        pullRequest: () => {
          throw new Error('should not be called');
        },
      });

      router(createPushEvent());
    });

    it('throws for invalid route keys', () => {
      expect(() =>
        createGithubWebhookRouter({
          'not-a-real-event': () => {},
        } as unknown as Record<string, (event: unknown) => void>),
      ).toThrow('Unsupported webhook route key');
    });

    it('infers route handler payload types', () => {
      createGithubWebhookRouter({
        push: (event) => {
          expectTypeOf(event).toEqualTypeOf<WebhookEventMap['push']>();
        },
        pullRequestOpened: (event) => {
          expectTypeOf(event).toEqualTypeOf<
            Extract<WebhookEventMap['pull_request'], { action: 'opened' }>
          >();
        },
      });
    });
  });

  describe('dynamic registration with .on()/.off()', () => {
    it('emits base event to registered handler', () => {
      const event = createPushEvent();
      const calls: string[] = [];
      const router = createGithubWebhookRouter();

      router.on('push', (event) => {
        calls.push(event.repository.full_name);
      });

      router(event);
      expect(calls).toEqual([event.repository.full_name]);
    });

    it('emits action-specific event', () => {
      const calls: string[] = [];
      const router = createGithubWebhookRouter();

      router.on('pullRequestOpened', (event) => {
        calls.push(event.action);
      });

      router.on('pullRequestClosed', (event) => {
        calls.push(event.action);
      });

      router(createPullRequestOpenedEvent());
      expect(calls).toEqual(['opened']);
    });

    it('emits both action-specific and base events', () => {
      const calls: string[] = [];
      const router = createGithubWebhookRouter();

      router.on('pullRequestOpened', () => {
        calls.push('opened');
      });

      router.on('pullRequest', () => {
        calls.push('base');
      });

      router(createPullRequestOpenedEvent());
      expect(calls).toEqual(['opened', 'base']);
    });

    it('does nothing when no listener matches', () => {
      const router = createGithubWebhookRouter();

      router.on('pullRequest', () => {
        throw new Error('should not be called');
      });

      router(createPushEvent());
    });

    it('supports multiple handlers for the same event', () => {
      const calls: string[] = [];
      const router = createGithubWebhookRouter();

      router.on('push', () => {
        calls.push('handler1');
      });

      router.on('push', () => {
        calls.push('handler2');
      });

      router(createPushEvent());
      expect(calls).toEqual(['handler1', 'handler2']);
    });

    it('off() removes a handler', () => {
      const calls: string[] = [];
      const router = createGithubWebhookRouter();
      const handler = () => {
        calls.push('should-not-fire');
      };

      router.on('push', handler);
      router.off('push', handler);

      router(createPushEvent());
      expect(calls).toEqual([]);
    });

    it('removeAllListeners() clears all handlers', () => {
      const calls: string[] = [];
      const router = createGithubWebhookRouter();

      router.on('push', () => {
        calls.push('push');
      });

      router.on('pullRequest', () => {
        calls.push('pr');
      });

      router.removeAllListeners();

      router(createPushEvent());
      router(createPullRequestOpenedEvent());
      expect(calls).toEqual([]);
    });

    it('removeAllListeners(event) clears handlers for a specific event', () => {
      const calls: string[] = [];
      const router = createGithubWebhookRouter();

      router.on('push', () => {
        calls.push('push');
      });

      router.on('pullRequest', () => {
        calls.push('pr');
      });

      router.removeAllListeners('push');

      router(createPushEvent());
      router(createPullRequestOpenedEvent());
      expect(calls).toEqual(['pr']);
    });

    it('is chainable', () => {
      const router = createGithubWebhookRouter();
      const handler = () => {};

      const result = router.on('push', handler).off('push', handler).on('push', handler);

      expect(result).toBe(router);
    });

    it('infers event payload types on .on()', () => {
      const router = createGithubWebhookRouter();

      router.on('push', (event) => {
        expectTypeOf(event).toEqualTypeOf<WebhookEventMap['push']>();
      });

      router.on('pullRequestOpened', (event) => {
        expectTypeOf(event).toEqualTypeOf<
          Extract<WebhookEventMap['pull_request'], { action: 'opened' }>
        >();
      });

      expectTypeOf<WebhookRouteEvent<'push'>>().toEqualTypeOf<WebhookEventMap['push']>();
      expectTypeOf<WebhookRouteEvent<'pullRequestOpened'>>().toEqualTypeOf<
        Extract<WebhookEventMap['pull_request'], { action: 'opened' }>
      >();
    });
  });

  describe('mixed config + dynamic registration', () => {
    it('supports both initial handlers and .on() handlers', () => {
      const calls: string[] = [];

      const router = createGithubWebhookRouter({
        push: () => {
          calls.push('config-push');
        },
      });

      router.on('pullRequestOpened', () => {
        calls.push('dynamic-pr');
      });

      router(createPushEvent());
      router(createPullRequestOpenedEvent());
      expect(calls).toEqual(['config-push', 'dynamic-pr']);
    });
  });

  describe('async handlers', () => {
    it('handles async handlers (fire-and-forget)', async () => {
      const calls: number[] = [];
      const router = createGithubWebhookRouter();

      router.on('pullRequestClosed', async (event) => {
        calls.push(await Promise.resolve(event.pull_request.id));
      });

      const event = createPullRequestClosedEvent();
      router(event);

      // Give the async handler time to resolve
      await new Promise((resolve) => setTimeout(resolve, 10));
      expect(calls).toEqual([event.pull_request.id]);
    });
  });

  describe('error handling', () => {
    it('emits errors from sync handlers to error listener', () => {
      const router = createGithubWebhookRouter();
      const errors: unknown[] = [];
      const testError = new Error('sync error');

      router.on('push', () => {
        throw testError;
      });

      router.on('error', (err) => {
        errors.push(err);
      });

      router(createPushEvent());
      expect(errors).toEqual([testError]);
    });

    it('emits errors from async handlers to error listener', async () => {
      const router = createGithubWebhookRouter();
      const errors: unknown[] = [];
      const testError = new Error('async error');

      router.on('push', () => {
        return Promise.reject(testError);
      });

      router.on('error', (err) => {
        errors.push(err);
      });

      router(createPushEvent());

      // Give the async rejection time to propagate
      await new Promise((resolve) => setTimeout(resolve, 10));
      expect(errors).toEqual([testError]);
    });

    it('throws if handler errors and no error listener registered', () => {
      const router = createGithubWebhookRouter();

      router.on('push', () => {
        throw new Error('unhandled');
      });

      expect(() => router(createPushEvent())).toThrow('unhandled');
    });
  });

  describe('return type', () => {
    it('returns a WebhookRouter', () => {
      const router = createGithubWebhookRouter();
      expectTypeOf(router).toMatchTypeOf<WebhookRouter>();
    });

    it('is callable with void return', () => {
      const router = createGithubWebhookRouter();
      const result = router(createPushEvent());
      expectTypeOf(result).toEqualTypeOf<void>();
    });
  });
});
