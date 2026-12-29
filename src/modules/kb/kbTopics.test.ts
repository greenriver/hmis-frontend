import { describe, expect, it } from 'vitest';

import { KB_TOPICS_BY_ROUTE, kbTopicsForRoute } from './kbTopics';
import {
  allRoutes,
  ClientDashboardRoutes,
  EnrollmentDashboardRoutes,
  ProjectDashboardRoutes,
  Routes,
} from '@/routes/routes';

describe('KB_TOPICS_BY_ROUTE', () => {
  it('only uses routes that exist', () => {
    const knownPaths = allRoutes.map(({ path }) => path);
    const mappedPaths = Object.keys(KB_TOPICS_BY_ROUTE);

    expect(mappedPaths.length).toBeGreaterThan(0);
    mappedPaths.forEach((path) => {
      expect(knownPaths).toContain(path);
    });
  });

  it('lists each topic once per route, in the format the warehouse requires', () => {
    Object.values(KB_TOPICS_BY_ROUTE).forEach((topics) => {
      expect(topics.length).toBeGreaterThan(0);
      expect(new Set(topics).size).toBe(topics.length);
      topics.forEach((topic) => {
        expect(topic).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      });
    });
  });
});

describe('kbTopicsForRoute', () => {
  it('returns the topics for a route, most specific first', () => {
    expect(kbTopicsForRoute(Routes.CLIENT_SEARCH)).toEqual(['finding-clients']);
    expect(kbTopicsForRoute(EnrollmentDashboardRoutes.EXIT)).toEqual([
      'exits',
      'hud-assessments',
    ]);
    expect(kbTopicsForRoute(ClientDashboardRoutes.PROFILE)).toEqual([
      'client-details',
      'client-alerts',
    ]);
  });

  it('returns no topics for a route without any, or for no route', () => {
    expect(kbTopicsForRoute(ProjectDashboardRoutes.FUNDERS)).toEqual([]);
    expect(kbTopicsForRoute(undefined)).toEqual([]);
  });
});
