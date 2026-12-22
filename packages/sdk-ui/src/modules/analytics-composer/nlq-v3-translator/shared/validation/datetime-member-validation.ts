import { DateLevels } from '@sisense/sdk-data';

import { joinPathStrings } from '../utils/error-path.js';
import {
  formatExpectedMemberHint,
  isCompactYearWeekKey,
  isFourDigitYear,
  isValidIsoDateString,
  NULL_MEMBER,
} from './datetime-validation-utils.js';

const WEEK_NUMBER_ONLY = /^\d{1,2}$/;

function argPath(pathPrefix: string, segment: string): string {
  const prefix = pathPrefix.endsWith('.') ? pathPrefix.slice(0, -1) : pathPrefix;
  return joinPathStrings(prefix, segment);
}

/**
 * Validates the members of a members filter on a date level attribute. An empty list is valid
 * (include all).
 *
 * @param members - The filter members.
 * @param granularity - The date level of the filtered attribute.
 * @param pathPrefix - Prefix of the error paths.
 * @throws Error if `members` is not an array, the level is `WeekOfYear`, or a member is not a
 *   valid value for the level.
 */
export function validateDatetimeMemberStrings(
  members: unknown[],
  granularity: string,
  pathPrefix: string,
): void {
  // Empty members is an include-all no-op.
  if (Array.isArray(members) && members.length === 0) {
    return;
  }

  if (!Array.isArray(members)) {
    throw new Error(
      `${pathPrefix}: members filter requires at least one member for ${granularity}.`,
    );
  }

  if (granularity === DateLevels.WeekOfYear) {
    throw new Error(
      `${argPath(pathPrefix, 'args[0]')}: members filters do not support WeekOfYear. Use ${
        DateLevels.Weeks
      } with ISO week-start datetimes instead.`,
    );
  }

  members.forEach((member, index) => {
    validateSingleDatetimeMember(
      String(member),
      granularity,
      argPath(pathPrefix, `args[1][${index}]`),
    );
  });
}

function validateSingleDatetimeMember(member: string, granularity: string, path: string): void {
  if (member === NULL_MEMBER) {
    return;
  }

  if (member === 'null' || member === 'undefined' || member.trim() === '') {
    throw new Error(`${path}: member must be a non-empty string.`);
  }

  if (isCompactYearWeekKey(member)) {
    throw new Error(
      `${path}: compact week key '${member}' is not valid. Expected ${formatExpectedMemberHint(
        DateLevels.Weeks,
      )}.`,
    );
  }

  if (WEEK_NUMBER_ONLY.test(member)) {
    throw new Error(
      `${path}: bare week number '${member}' is not valid. Expected ${formatExpectedMemberHint(
        granularity,
      )}.`,
    );
  }

  if (granularity === DateLevels.Years) {
    if (isFourDigitYear(member) || isValidIsoDateString(member)) {
      return;
    }
    throw new Error(
      `${path}: invalid Years member '${member}'. Expected ${formatExpectedMemberHint(
        DateLevels.Years,
      )}.`,
    );
  }

  if (/^\d+$/.test(member)) {
    throw new Error(
      `${path}: numeric member '${member}' is not valid for ${granularity}. Expected ${formatExpectedMemberHint(
        granularity,
      )}.`,
    );
  }

  if (!isValidIsoDateString(member)) {
    throw new Error(
      `${path}: invalid datetime member '${member}' for ${granularity}. Expected ${formatExpectedMemberHint(
        granularity,
      )}.`,
    );
  }
}

/**
 * Checks that a list of (normalized) members has no duplicates.
 *
 * @param members - The members to check.
 * @param pathPrefix - Prefix of the error message.
 * @throws Error naming the first duplicate member.
 */
export function validateNoDuplicateMembers(members: string[], pathPrefix: string): void {
  const seen = new Set<string>();
  for (const member of members) {
    if (seen.has(member)) {
      throw new Error(`${pathPrefix}: duplicate member '${member}' after normalization.`);
    }
    seen.add(member);
  }
}
