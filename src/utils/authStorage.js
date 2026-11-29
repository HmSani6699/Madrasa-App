const MAX_STORED_DATA_URL_LENGTH = 8192;

/**
 * Strip oversized inline data URLs (such as large base64 photos or logos)
 * before persisting to localStorage so auth state stays within browser quota.
 */
const stripOversizedMedia = (value) => {
  if (Array.isArray(value)) {
    return value.map(stripOversizedMedia);
  }
  if (value && typeof value === "object") {
    const cleaned = {};
    for (const [key, entry] of Object.entries(value)) {
      cleaned[key] = stripOversizedMedia(entry);
    }
    return cleaned;
  }
  if (
    typeof value === "string" &&
    value.startsWith("data:") &&
    value.length > MAX_STORED_DATA_URL_LENGTH
  ) {
    return "";
  }
  return value;
};

/**
 * Safely persist JSON-serializable auth state in localStorage, removing
 * oversized inline media and ignoring storage quota errors.
 */
export const safeSetAuthStorage = (key, value) => {
  try {
    if (value === null || value === undefined) {
      localStorage.removeItem(key);
      return;
    }
    localStorage.setItem(key, JSON.stringify(stripOversizedMedia(value)));
  } catch {
    // Ignore storage quota errors so auth never fails when payloads are large.
  }
};
