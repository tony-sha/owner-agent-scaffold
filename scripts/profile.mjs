export const ADAPTERS = new Set(['generic', 'orca']);

const REQUIRED_STRINGS = ['agentName', 'slug', 'mission'];

export function isValidDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [year, month, day] = value.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return parsed.getUTCFullYear() === year
    && parsed.getUTCMonth() === month - 1
    && parsed.getUTCDate() === day;
}

export function normalizeProfile(profile) {
  if (!profile || typeof profile !== 'object' || Array.isArray(profile)) {
    throw new Error('Profile must be a JSON object.');
  }

  for (const key of REQUIRED_STRINGS) {
    if (typeof profile[key] !== 'string' || !profile[key].trim()) {
      throw new Error(`Profile field "${key}" must be a non-empty string.`);
    }
  }

  if (!Array.isArray(profile.products) || profile.products.length === 0) {
    throw new Error('Profile field "products" must be a non-empty array of strings.');
  }
  if (profile.products.some((item) => typeof item !== 'string' || !item.trim())) {
    throw new Error('Every entry in "products" must be a non-empty string.');
  }

  if (typeof profile.reporting !== 'string' || !profile.reporting.trim()) {
    throw new Error('Profile field "reporting" must be a non-empty string.');
  }
  const reporting = profile.reporting.trim();

  if (!Array.isArray(profile.boundaries) || profile.boundaries.length === 0
    || profile.boundaries.some((item) => typeof item !== 'string' || !item.trim())) {
    throw new Error('Profile field "boundaries" must be a non-empty array of non-empty strings.');
  }
  const boundaries = profile.boundaries.map((item) => item.trim());

  const adapter = profile.adapter === undefined ? 'generic' : profile.adapter;
  if (typeof adapter !== 'string' || !ADAPTERS.has(adapter)) {
    throw new Error('Profile field "adapter" must be "generic" or "orca".');
  }

  if (profile.initializedAt !== undefined && !isValidDate(profile.initializedAt)) {
    throw new Error('Profile field "initializedAt" must be a valid YYYY-MM-DD date.');
  }

  return {
    ...profile,
    agentName: profile.agentName.trim(),
    slug: profile.slug.trim(),
    mission: profile.mission.trim(),
    products: profile.products.map((item) => item.trim()),
    reporting,
    boundaries,
    adapter,
  };
}
