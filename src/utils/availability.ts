import type { AvailableRoom } from "../types/api";

export function getAvailableUnitCount(
  room: Pick<AvailableRoom, "availableUnits" | "category" | "maxOccupancy">,
): number {
  const reportedAvailability = room.availableUnits;
  if (typeof reportedAvailability === "number" && Number.isFinite(reportedAvailability)) {
    return Math.max(0, Math.floor(reportedAvailability));
  }
  return room.category === "DORMITORY"
    ? Math.max(0, Math.floor(room.maxOccupancy))
    : 1;
}
