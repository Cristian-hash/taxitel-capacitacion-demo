import { Injectable } from '@angular/core';
import { TourCondition, TourStep } from '../core/models';
import { TourActionEvent, TourConditionContext } from './tour.types';

const BLOCKED_SEGMENTS = new Set(['__proto__', 'constructor', 'prototype']);

@Injectable({ providedIn: 'root' })
export class TourActionHandlerService {
  validatePracticalAction(step: TourStep, action: TourActionEvent): boolean {
    if (!step.expectedAction) {
      return false;
    }

    if (action.targetId !== step.expectedAction.targetId) {
      return false;
    }

    if (
      step.expectedAction.actionType !== undefined &&
      action.actionType !== step.expectedAction.actionType
    ) {
      return false;
    }

    return true;
  }

  resolveFieldPath(context: TourConditionContext, fieldPath: string): unknown {
    if (!fieldPath) {
      return undefined;
    }

    const segments = fieldPath.split('.');
    let current: unknown = context;

    for (const segment of segments) {
      if (!segment || BLOCKED_SEGMENTS.has(segment)) {
        return undefined;
      }
      if (current === null || (typeof current !== 'object' && !Array.isArray(current))) {
        return undefined;
      }
      if (!Object.prototype.hasOwnProperty.call(current, segment)) {
        return undefined;
      }
      current = (current as Readonly<Record<string, unknown>>)[segment];
    }

    return current;
  }

  evaluateCondition(condition: TourCondition, context: TourConditionContext): boolean {
    const actual = this.resolveFieldPath(context, condition.field);
    const expected = condition.value;

    switch (condition.operator) {
      case 'eq':
        return actual === expected;
      case 'neq':
        return actual !== expected;
      case 'gt':
        return typeof actual === 'number' && typeof expected === 'number' && actual > expected;
      case 'gte':
        return typeof actual === 'number' && typeof expected === 'number' && actual >= expected;
      case 'contains':
        if (Array.isArray(actual)) {
          return actual.includes(expected);
        }
        if (typeof actual === 'string') {
          return actual.includes(String(expected));
        }
        return false;
      default:
        return false;
    }
  }
}
