/**
 * Lightweight Zod resolver for React Hook Form so we strictly respect
 * SRS Section 2.5 dependency constraints (no extra @hookform/resolvers package needed).
 */
export function zodResolver(schema) {
  return async (values) => {
    const result = schema.safeParse(values);
    if (result.success) {
      return { values: result.data, errors: {} };
    }

    const errors = {};
    for (const issue of result.error.issues) {
      const path = issue.path.join('.');
      if (path && !errors[path]) {
        errors[path] = {
          type: issue.code || 'validation',
          message: issue.message,
        };
      }
    }
    return { values: {}, errors };
  };
}
