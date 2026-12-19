import { createInstance } from 'i18next';
import { describe, expect, it } from 'vitest';

import { ApiError } from '../api/problem';
import { codeMessage, errorMessage } from './error-message';
import { en } from './locales/en';

const i18n = createInstance();
await i18n.init({ lng: 'en', resources: { en: { translation: en } }, keySeparator: false });

describe('errorMessage', () => {
  describe('given an API error with a known code', () => {
    it('should answer the message of the code', () => {
      const error = new ApiError({ status: 409, code: 'reservation.no_table_available', errors: [] });

      expect(errorMessage(error, i18n.t)).toBe('No table is free at that time. Try another one.');
    });
  });

  describe('given an API error with an unknown code', () => {
    it('should fall back to the message of its status', () => {
      const error = new ApiError({ status: 403, code: 'something.new', errors: [] });

      expect(errorMessage(error, i18n.t)).toBe('You are not allowed to do this.');
    });
  });

  describe('given an error that did not come from the API', () => {
    it('should answer the generic message', () => {
      expect(errorMessage(new TypeError('Failed to fetch'), i18n.t)).toBe('Something went wrong. Please try again.');
    });
  });
});

describe('codeMessage', () => {
  describe('given a reason the API sent', () => {
    it('should answer the message of its code', () => {
      expect(codeMessage('reservation.outside_open_shift', i18n.t)).toBe('The restaurant is closed at that time.');
    });
  });

  describe('given a reason the web does not know', () => {
    it('should answer the generic message', () => {
      expect(codeMessage('something.new', i18n.t)).toBe('Something went wrong. Please try again.');
    });
  });
});

const LOCALES = import.meta.glob<Record<string, Record<string, string>>>('./locales/*.ts', { eager: true });

describe('locales', () => {
  describe('given every language of the web', () => {
    describe('when their keys are compared with English', () => {
      it.each(Object.entries(LOCALES))('should have the same keys in %s', (_path, locale) => {
        const [messages = {}] = Object.values(locale);

        expect(Object.keys(messages).sort()).toStrictEqual(Object.keys(en).sort());
      });
    });
  });
});
