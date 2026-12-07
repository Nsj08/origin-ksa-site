export function validateFeedbackForm(value: string, field: string) {
  if (field && !/^[A-Za-z][A-Za-z0-9_.-]{0,79}$/.test(field)) {
    throw new Error('Use the feedback provider’s exact question parameter name.');
  }
  if (!value) return null;
  const destination = new URL(value);
  if (destination.protocol !== 'https:' || destination.username || destination.password) {
    throw new Error('The feedback form must use public HTTPS without credentials.');
  }
  return destination;
}

export function prefilledFeedbackUrl(form: string, field: string, query: string): string {
  const destination = validateFeedbackForm(form, field);
  if (!destination || !field) throw new Error('A prefill destination and question parameter are required.');
  destination.searchParams.set(field, query.trim().slice(0, 300));
  return destination.href;
}
