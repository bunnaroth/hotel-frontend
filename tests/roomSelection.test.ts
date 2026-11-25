import { describe, expect, it } from "vitest";
import {
  parseRoomIds,
  parseRoomSelections,
  serializeRoomSelections,
} from "../src/utils/roomSelection";

describe("parseRoomIds", () => {
  it("accepts multiple IDs and the legacy single-room parameter", () => {
    expect(parseRoomIds("10,20", null)).toEqual([10, 20]);
    expect(parseRoomIds(null, "10")).toEqual([10]);
  });

  describe("room selections", () => {
    it("parses and serializes per-room quantities", () => {
      const selections = [
        { roomId: 10, quantity: 3 },
        { roomId: 20, quantity: 1 },
      ];

      expect(serializeRoomSelections(selections)).toBe("10:3,20:1");
      expect(parseRoomSelections("10:3,20:1")).toEqual(selections);
      expect(parseRoomSelections(null, "10,20")).toEqual([
        { roomId: 10, quantity: 1 },
        { roomId: 20, quantity: 1 },
      ]);
    });

    it("rejects malformed or duplicate room selections", () => {
      expect(parseRoomSelections("10:2,bad")).toEqual([]);
      expect(parseRoomSelections("10:2,10:3")).toEqual([]);
      expect(parseRoomSelections("10:0")).toEqual([]);
    });
  });

  it("rejects malformed, duplicate, or unsafe room IDs", () => {
    expect(parseRoomIds("10,not-a-number", null)).toEqual([]);
    expect(parseRoomIds("10,10", null)).toEqual([]);
    expect(parseRoomIds("9007199254740992", null)).toEqual([]);
  });
});
