import { z } from 'zod';
import { insertMazeSchema, insertRunSchema, mazes, runs } from './schema';

// ============================================
// SHARED ERROR SCHEMAS
// ============================================
export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

// ============================================
// API CONTRACT
// ============================================
export const api = {
  mazes: {
    list: {
      method: 'GET' as const,
      path: '/api/mazes',
      responses: {
        200: z.array(z.custom<typeof mazes.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/mazes',
      input: insertMazeSchema,
      responses: {
        201: z.custom<typeof mazes.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/mazes/:id',
      responses: {
        200: z.custom<typeof mazes.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
  },
  runs: {
    list: {
      method: 'GET' as const,
      path: '/api/runs',
      responses: {
        200: z.array(z.custom<typeof runs.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/runs',
      input: insertRunSchema,
      responses: {
        201: z.custom<typeof runs.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
  }
};

// ============================================
// HELPER
// ============================================
export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}

// ============================================
// TYPE EXPORTS
// ============================================
export type MazeInput = z.infer<typeof api.mazes.create.input>;
export type RunInput = z.infer<typeof api.runs.create.input>;
