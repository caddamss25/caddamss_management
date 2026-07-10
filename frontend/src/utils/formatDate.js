/**
 * Safely parses any date format including Java LocalDateTime array serialization.
 * @param {any} d
 * @returns {Date|null}
 */
export function safeParseDate(d) {
  if (!d) return null;
  if (d instanceof Date) {
    return isNaN(d.getTime()) ? null : d;
  }
  
  // If it's a numeric array like [2026, 5, 21, 12, 34]
  if (Array.isArray(d)) {
    const [year, month = 1, day = 1, hour = 0, minute = 0, second = 0] = d;
    return new Date(year, month - 1, day, hour, minute, second);
  }
  
  if (typeof d === 'string') {
    let trimmed = d.trim();
    // If it's a stringified array like "[2026, 5, 21, 12, 34]"
    if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
      try {
        const arr = JSON.parse(trimmed);
        if (Array.isArray(arr)) {
          const [year, month = 1, day = 1, hour = 0, minute = 0, second = 0] = arr;
          return new Date(year, month - 1, day, hour, minute, second);
        }
      } catch (e) {}
    }
    
    // Parse ISO format "YYYY-MM-DDTHH:mm:ss" or "YYYY-MM-DD HH:mm:ss" deterministically in local timezone
    const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})[T\s](\d{2}):(\d{2}):(\d{2})$/);
    if (isoMatch) {
      const [_, y, m, d, h, min, s] = isoMatch;
      return new Date(parseInt(y), parseInt(m) - 1, parseInt(d), parseInt(h), parseInt(min), parseInt(s));
    }

    // Parse "YYYY-MM-DD" deterministically in local timezone
    const dateMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (dateMatch) {
      const [_, y, m, d] = dateMatch;
      return new Date(parseInt(y), parseInt(m) - 1, parseInt(d));
    }

    // Check if it can be directly parsed
    const parsed = new Date(trimmed);
    if (!isNaN(parsed.getTime())) return parsed;
  }
  
  const parsed = new Date(d);
  return isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * Format a date string or LocalDateTime into a readable format.
 * @param {string|Date} date
 * @returns {string}
 */
export function formatDate(date) {
  const parsed = safeParseDate(date);
  if (!parsed) {
    if (typeof date === 'string' && date.trim()) {
      return date.trim();
    }
    return '—';
  }
  return parsed.toLocaleDateString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric'
  })
}

/**
 * Format a date with time.
 * @param {string|Date} date
 * @returns {string}
 */
export function formatDateTime(date) {
  const parsed = safeParseDate(date);
  if (!parsed) {
    if (typeof date === 'string' && date.trim()) {
      return date.trim();
    }
    return '—';
  }
  return parsed.toLocaleString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit'
  })
}

/**
 * Relative time (e.g., "2 hours ago").
 * @param {string|Date} date
 * @returns {string}
 */
export function timeAgo(date) {
  const parsed = safeParseDate(date);
  if (!parsed) return '—';
  const seconds = Math.floor((Date.now() - parsed.getTime()) / 1000)
  const units = [
    { label: 'year',   secs: 31536000 },
    { label: 'month',  secs: 2592000 },
    { label: 'day',    secs: 86400 },
    { label: 'hour',   secs: 3600 },
    { label: 'minute', secs: 60 },
    { label: 'second', secs: 1 }
  ]
  for (const { label, secs } of units) {
    const n = Math.floor(seconds / secs)
    if (n >= 1) return `${n} ${label}${n > 1 ? 's' : ''} ago`
  }
  return 'just now'
}

