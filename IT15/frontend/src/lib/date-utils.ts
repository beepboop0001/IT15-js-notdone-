/**
 * Sort items by date field in descending order (latest to oldest)
 */
export function sortByDateDesc<T>(items: T[], dateField: keyof T): T[] {
  return [...items].sort((a, b) => {
    const dateA = new Date(a[dateField] as any).getTime();
    const dateB = new Date(b[dateField] as any).getTime();
    return dateB - dateA; // Descending order (latest first)
  });
}

/**
 * Filter items by date range
 */
export function filterByDateRange<T>(
  items: T[],
  dateField: keyof T,
  startDate: string,
  endDate: string
): T[] {
  if (!startDate && !endDate) return items;

  return items.filter((item) => {
    const itemDate = new Date(item[dateField] as any);
    const start = startDate ? new Date(startDate) : null;
    const end = endDate ? new Date(endDate) : null;

    // Set time to start/end of day for accurate comparison
    if (start) start.setHours(0, 0, 0, 0);
    if (end) end.setHours(23, 59, 59, 999);

    if (start && end) {
      return itemDate >= start && itemDate <= end;
    } else if (start) {
      return itemDate >= start;
    } else if (end) {
      return itemDate <= end;
    }
    return true;
  });
}
