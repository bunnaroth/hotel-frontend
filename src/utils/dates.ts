export function toDateInputValue(date: Date): string {
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return localDate.toISOString().slice(0, 10);
}

export function todayDateInputValue(): string {
  return toDateInputValue(new Date());
}

export function nextDayDateInputValue(): string {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  return toDateInputValue(tomorrow);
}

export function addOneDay(dateValue: string): string {
  const date = new Date(`${dateValue}T12:00:00`);
  date.setDate(date.getDate() + 1);
  return toDateInputValue(date);
}

export function isValidStay(checkInDate: string, checkOutDate: string): boolean {
  return Boolean(checkInDate && checkOutDate && checkInDate < checkOutDate);
}

export function countNights(checkInDate: string, checkOutDate: string): number {
  if (!isValidStay(checkInDate, checkOutDate)) return 0;
  const start = new Date(`${checkInDate}T00:00:00Z`);
  const end = new Date(`${checkOutDate}T00:00:00Z`);
  return Math.round((end.getTime() - start.getTime()) / 86_400_000);
}

export function formatDate(dateValue: string): string {
  const [year, month, day] = dateValue.split("-").map(Number);
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(year, month - 1, day));
}
