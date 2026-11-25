import type { RoomSelection } from "../types/api";

export function parseRoomIds(
  roomIdsParameter: string | null,
  legacyRoomIdParameter: string | null,
): number[] {
  const rawIds = roomIdsParameter ?? legacyRoomIdParameter;
  if (!rawIds) return [];

  const values = rawIds.split(",");
  if (values.some((value) => !/^\d+$/.test(value))) return [];

  const roomIds = values.map(Number);
  if (
    roomIds.some((roomId) => !Number.isSafeInteger(roomId) || roomId < 1) ||
    new Set(roomIds).size !== roomIds.length
  ) {
    return [];
  }

  return roomIds;
}

export function parseRoomSelections(
  selectionParameter: string | null,
  legacyRoomIdsParameter: string | null = null,
): RoomSelection[] {
  if (selectionParameter === null) {
    return parseRoomIds(legacyRoomIdsParameter, null).map((roomId) => ({ roomId, quantity: 1 }));
  }
  if (!selectionParameter) return [];

  const selections: RoomSelection[] = [];
  const roomIds = new Set<number>();
  for (const value of selectionParameter.split(",")) {
    const match = /^(\d+):(\d+)$/.exec(value);
    if (!match) return [];

    const roomId = Number(match[1]);
    const quantity = Number(match[2]);
    if (
      !Number.isSafeInteger(roomId) ||
      roomId < 1 ||
      !Number.isSafeInteger(quantity) ||
      quantity < 1 ||
      roomIds.has(roomId)
    ) {
      return [];
    }

    roomIds.add(roomId);
    selections.push({ roomId, quantity });
  }
  return selections;
}

export function serializeRoomSelections(selections: RoomSelection[]): string {
  return selections.map(({ roomId, quantity }) => `${roomId}:${quantity}`).join(",");
}
