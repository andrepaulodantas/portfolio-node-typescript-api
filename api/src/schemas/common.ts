import { z } from 'zod';

export function queryString(max = 120) {
  return z.preprocess((value) => {
    const raw = Array.isArray(value) ? value[0] : value;
    if (typeof raw !== 'string') return undefined;
    const trimmed = raw.trim();
    return trimmed.length ? trimmed : undefined;
  }, z.string().max(max).optional());
}

export function queryNumber(defaultValue: number, max: number) {
  return z.preprocess((value) => {
    const raw = Array.isArray(value) ? value[0] : value;
    if (raw === undefined || raw === '') return defaultValue;
    return raw;
  }, z.coerce.number().int().min(1).max(max));
}

export const isbnSchema = z
  .string()
  .trim()
  .transform((value) => value.replace(/[-\s]/g, '').toUpperCase())
  .refine((value) => /^\d{13}$/.test(value) || /^\d{9}[\dX]$/.test(value), {
    message: 'ISBN inválido',
  });
