import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, BedDouble, ChevronDown, ListFilter, UsersRound } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import ReservationSummary from "../../components/common/ReservationSummary";
import StaySearchForm from "../../components/common/StaySearchForm";
import type { StaySearchValues } from "../../components/common/StaySearchForm";
import { getApiErrorMessage, searchAvailability } from "../../services/api";
import type { AvailableRoom, RoomSelection } from "../../types/api";
import { getAvailableUnitCount as getRoomAvailableUnitCount } from "../../utils/availability";
import { countNights, formatDate, isValidStay } from "../../utils/dates";
import { formatAmount } from "../../utils/formatters";
import { parseRoomSelections, serializeRoomSelections } from "../../utils/roomSelection";
import { getRoomImageUrl } from "../../utils/roomImages";

interface RoomTypeGroup {
  id: number;
  name: string;
  code: string;
  category: AvailableRoom["category"];
  maxOccupancy: number;
  nightlyRate: string | number;
  rooms: Array<{ roomId: number; availableUnits: number }>;
  imageKey: AvailableRoom["imageKey"];
}

function groupByRoomType(rooms: AvailableRoom[]): RoomTypeGroup[] {
  const groups = new Map<number, RoomTypeGroup>();
  for (const room of rooms) {
    const group = groups.get(room.roomTypeId);
    if (group) {
      group.rooms.push({
        roomId: room.roomId,
        availableUnits: getRoomAvailableUnitCount(room),
      });
    } else {
      groups.set(room.roomTypeId, {
        id: room.roomTypeId,
        name: room.roomTypeName,
        code: room.roomTypeCode,
        category: room.category,
        maxOccupancy: room.maxOccupancy,
        nightlyRate: room.baseNightlyRate,
        rooms: [{
          roomId: room.roomId,
          availableUnits: getRoomAvailableUnitCount(room),
        }],
        imageKey: room.imageKey,
      });
    }
  }
  return Array.from(groups.values());
}

function getGroupAvailableUnitCount(room: RoomTypeGroup): number {
  return room.rooms.reduce((total, availableRoom) => total + availableRoom.availableUnits, 0);
}

function getAvailabilityLabel(room: RoomTypeGroup): string {
  const count = getGroupAvailableUnitCount(room);
  const unit = room.category === "DORMITORY" ? "bed" : "room";
  const label = `${count} ${unit}${count === 1 ? "" : "s"} left`;
  return count === 1 ? `Only ${label}` : label;
}

function getSelectedUnitCount(room: RoomTypeGroup, selections: RoomSelection[]) {
  const roomIds = new Set(room.rooms.map(({ roomId }) => roomId));
  return selections.reduce(
    (total, selection) => total + (roomIds.has(selection.roomId) ? selection.quantity : 0),
    0,
  );
}

function selectionsForQuantity(
  room: RoomTypeGroup,
  selections: RoomSelection[],
  targetQuantity: number,
): RoomSelection[] {
  const roomIds = new Set(room.rooms.map(({ roomId }) => roomId));
  const updated = selections.filter((selection) => !roomIds.has(selection.roomId));
  const quantities = new Map<number, number>();
  let remaining = Math.min(
    Math.max(0, targetQuantity),
    getGroupAvailableUnitCount(room),
  );

  for (const availableRoom of room.rooms) {
    const currentQuantity = selections.find(
      (selection) => selection.roomId === availableRoom.roomId,
    )?.quantity ?? 0;
    const keptQuantity = Math.min(currentQuantity, availableRoom.availableUnits, remaining);
    if (keptQuantity > 0) quantities.set(availableRoom.roomId, keptQuantity);
    remaining -= keptQuantity;
  }

  for (const availableRoom of room.rooms) {
    if (remaining === 0) break;
    const currentQuantity = quantities.get(availableRoom.roomId) ?? 0;
    const addedQuantity = Math.min(
      availableRoom.availableUnits - currentQuantity,
      remaining,
    );
    if (addedQuantity > 0) {
      quantities.set(availableRoom.roomId, currentQuantity + addedQuantity);
      remaining -= addedQuantity;
    }
  }

  for (const availableRoom of room.rooms) {
    const quantity = quantities.get(availableRoom.roomId);
    if (quantity !== undefined) updated.push({ roomId: availableRoom.roomId, quantity });
  }
  return updated;
}

export default function RoomsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const checkInDate = searchParams.get("checkInDate") ?? "";
  const checkOutDate = searchParams.get("checkOutDate") ?? "";
  const guestCount = Number(searchParams.get("guestCount") ?? "1");
  const roomSelectionsParameter = searchParams.get("roomSelections");
  const legacyRoomIdsParameter = searchParams.get("roomIds");
  const selectedRoomSelections = useMemo(
    () => parseRoomSelections(roomSelectionsParameter, legacyRoomIdsParameter),
    [roomSelectionsParameter, legacyRoomIdsParameter],
  );
  const hasSearch = isValidStay(checkInDate, checkOutDate) && guestCount > 0;
  const [rooms, setRooms] = useState<AvailableRoom[]>([]);
  const [availableRooms, setAvailableRooms] = useState<AvailableRoom[]>([]);
  const [roomTypeOptions, setRoomTypeOptions] = useState<Array<{ id: number; name: string }>>([]);
  const [roomTypeFilter, setRoomTypeFilter] = useState("");
  const [roomTypeFilterOpen, setRoomTypeFilterOpen] = useState(false);
  const [quantityDialogRoomTypeId, setQuantityDialogRoomTypeId] = useState<number | null>(null);
  const [quantityDraft, setQuantityDraft] = useState(0);
  const roomTypeFilterRef = useRef<HTMLDivElement>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    if (quantityDialogRoomTypeId === null) return;

    function closeQuantityDialogOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setQuantityDialogRoomTypeId(null);
    }

    document.addEventListener("keydown", closeQuantityDialogOnEscape);
    return () => document.removeEventListener("keydown", closeQuantityDialogOnEscape);
  }, [quantityDialogRoomTypeId]);

  useEffect(() => {
    setAvailableRooms([]);
    setRoomTypeOptions([]);
    setRoomTypeFilter("");
    setRoomTypeFilterOpen(false);
  }, [checkInDate, checkOutDate, guestCount]);

  useEffect(() => {
    if (!roomTypeFilterOpen) return;

    function closeFilterOnOutsideClick(event: PointerEvent) {
      if (event.target instanceof Node && !roomTypeFilterRef.current?.contains(event.target)) {
        setRoomTypeFilterOpen(false);
      }
    }

    function closeFilterOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setRoomTypeFilterOpen(false);
    }

    document.addEventListener("pointerdown", closeFilterOnOutsideClick);
    document.addEventListener("keydown", closeFilterOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeFilterOnOutsideClick);
      document.removeEventListener("keydown", closeFilterOnEscape);
    };
  }, [roomTypeFilterOpen]);

  useEffect(() => {
    if (!hasSearch) {
      setRooms([]);
      setAvailableRooms([]);
      setIsLoading(false);
      setError("");
      return;
    }

    const controller = new AbortController();
    setIsLoading(true);
    setError("");
    const selectedRoomTypeId = roomTypeFilter ? Number(roomTypeFilter) : undefined;
    searchAvailability(
      {
        checkInDate,
        checkOutDate,
        guestCount: 1,
        ...(selectedRoomTypeId ? { roomTypeId: selectedRoomTypeId } : {}),
        page: 0,
        size: 100,
      },
      controller.signal,
    )
      .then((response) => {
        setRooms(response.content);
        setAvailableRooms((current) => {
          const roomsById = new Map(current.map((room) => [room.roomId, room]));
          for (const room of response.content) roomsById.set(room.roomId, room);
          return Array.from(roomsById.values());
        });
        if (!selectedRoomTypeId) {
          setRoomTypeOptions(
            groupByRoomType(response.content).map(({ id, name }) => ({ id, name })),
          );
        }
      })
      .catch((requestError: unknown) => {
        if (!controller.signal.aborted) setError(getApiErrorMessage(requestError));
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });

    return () => controller.abort();
  }, [checkInDate, checkOutDate, guestCount, hasSearch, retryCount, roomTypeFilter]);

  const roomTypes = useMemo(() => groupByRoomType(rooms), [rooms]);
  const quantityDialogRoom = roomTypes.find(({ id }) => id === quantityDialogRoomTypeId);
  const selectedRooms = useMemo(() => selectedRoomSelections.flatMap((selection) => {
    const room = availableRooms.find((availableRoom) => availableRoom.roomId === selection.roomId);
    return room ? [{ room, ...selection }] : [];
  }), [availableRooms, selectedRoomSelections]);
  const selectedCapacity = selectedRooms.reduce(
    (total, { room, quantity }) => total
      + (room.category === "DORMITORY" ? quantity : room.maxOccupancy),
    0,
  );
  const selectedNightlyRate = selectedRooms.reduce(
    (total, { room, quantity }) => total
      + Number(room.baseNightlyRate) * (room.category === "DORMITORY" ? quantity : 1),
    0,
  );
  const nights = countNights(checkInDate, checkOutDate);
  const searchValues = { checkInDate, checkOutDate, guestCount };

  function searchAgain(values: StaySearchValues) {
    setRoomTypeFilter("");
    setSearchParams({
      checkInDate: values.checkInDate,
      checkOutDate: values.checkOutDate,
      guestCount: String(values.guestCount),
    });
  }

  function updateRoomSelection(nextSelections: RoomSelection[]) {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      if (nextSelections.length > 0) {
        next.set("roomSelections", serializeRoomSelections(nextSelections));
      } else {
        next.delete("roomSelections");
      }
      next.delete("roomIds");
      return next;
    }, { replace: true });
  }

  function openQuantityDialog(room: RoomTypeGroup) {
    const availability = getGroupAvailableUnitCount(room);
    if (availability < 1) return;
    setQuantityDraft(Math.min(
      getSelectedUnitCount(room, selectedRoomSelections),
      availability,
    ));
    setQuantityDialogRoomTypeId(room.id);
  }

  function saveQuantitySelection() {
    if (!quantityDialogRoom) return;
    updateRoomSelection(
      selectionsForQuantity(quantityDialogRoom, selectedRoomSelections, quantityDraft),
    );
    setQuantityDialogRoomTypeId(null);
  }

  const quantityLimit = quantityDialogRoom
    ? getGroupAvailableUnitCount(quantityDialogRoom)
    : 0;
  const quantityUnit = quantityDialogRoom?.category === "DORMITORY" ? "bed" : "room";
  const quantityUnitPlural = `${quantityUnit}s`;

  function continueToBooking() {
    const query = new URLSearchParams({
      roomSelections: serializeRoomSelections(selectedRoomSelections),
      checkInDate,
      checkOutDate,
      guestCount: String(guestCount),
    });
    navigate(`/booking?${query.toString()}`);
  }

  return (
    <div className="page-section rooms-page">
      <section className="page-heading container">
        <p className="eyebrow">Your stay, your way</p>
        <h1>Rooms &amp; suites</h1>
      </section>

      <section aria-label="Update your room search" className="container results-search">
        <StaySearchForm
          compact
          initialValues={searchValues}
          onSearch={searchAgain}
          renderTrailingControl={(closeSearchPopovers) => hasSearch && roomTypeOptions.length > 1 ? (
            <div className="room-type-filter-control" ref={roomTypeFilterRef}>
              <button
                aria-expanded={roomTypeFilterOpen}
                aria-haspopup="dialog"
                aria-label={`Filter room type: ${roomTypeOptions.find(({ id }) => String(id) === roomTypeFilter)?.name ?? "All room types"}`}
                className="room-type-filter-button"
                onClick={() => {
                  closeSearchPopovers();
                  setRoomTypeFilterOpen((isOpen) => !isOpen);
                }}
                type="button"
              >
                <ListFilter aria-hidden="true" size={18} />
                <span>{roomTypeOptions.find(({ id }) => String(id) === roomTypeFilter)?.name ?? "All types"}</span>
                <ChevronDown aria-hidden="true" size={14} />
              </button>
              {roomTypeFilterOpen && (
                <div aria-label="Filter by room type" className="room-type-filter-popover" role="dialog">
                  <p className="room-type-filter-title">Room type</p>
                  <div aria-label="Room type options" className="room-type-filter-options" role="group">
                    <button
                      aria-pressed={!roomTypeFilter}
                      className={!roomTypeFilter ? "is-selected" : ""}
                      onClick={() => {
                        setRoomTypeFilter("");
                        setRoomTypeFilterOpen(false);
                      }}
                      type="button"
                    >
                      All room types
                    </button>
                    {roomTypeOptions.map((roomType) => (
                      <button
                        aria-pressed={roomTypeFilter === String(roomType.id)}
                        className={roomTypeFilter === String(roomType.id) ? "is-selected" : ""}
                        key={roomType.id}
                        onClick={() => {
                          setRoomTypeFilter(String(roomType.id));
                          setRoomTypeFilterOpen(false);
                        }}
                        type="button"
                      >
                        {roomType.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : null}
        />
      </section>

      <section aria-live="polite" className="container rooms-results">
        {hasSearch && !isLoading && !error && (
          <div className="results-heading">
            <div>
              <p className="eyebrow">Available for your dates</p>
              <h2>
                {formatDate(checkInDate)} – {formatDate(checkOutDate)}
              </h2>
            </div>
            <span className="results-guests">
              <UsersRound aria-hidden="true" size={16} />
              {guestCount} {guestCount === 1 ? "guest" : "guests"}
            </span>
          </div>
        )}

        {!hasSearch && (
          <div className="empty-state">
            <p className="eyebrow">Start with the dates</p>
            <h2>When would you like to stay?</h2>
            <p>Choose your dates above and we’ll show you what’s available.</p>
          </div>
        )}
        {isLoading && (
          <div className="loading-state" role="status">
            <span className="loading-indicator" />
            <p>Checking rooms for your dates…</p>
          </div>
        )}
        {error && (
          <div className="notice notice-error" role="alert">
            <strong>We couldn’t load availability.</strong>
            <p>{error}</p>
            <button
              className="text-link"
              onClick={() => setRetryCount((count) => count + 1)}
              type="button"
            >
              Try searching again
            </button>
          </div>
        )}
        {hasSearch && !isLoading && !error && roomTypes.length === 0 && (
          <div className="empty-state">
            <p className="eyebrow">No rooms found</p>
            <h2>Those dates are all booked up.</h2>
          </div>
        )}

        {!isLoading && !error && roomTypes.length > 0 && (
          <div className="room-results-layout">
            <div className="room-grid">
              {roomTypes.map((room) => {
                const selectedCount = getSelectedUnitCount(room, selectedRoomSelections);
                const isAddDisabled = getGroupAvailableUnitCount(room) === 0;
                return (
                <article className="room-card" key={room.id}>
                  <div
                    aria-label={`${room.name} room`}
                    className="room-card-image"
                    role="img"
                    style={{
                      backgroundImage: `url("${getRoomImageUrl(room.imageKey)}")`,
                    }}
                  >
                    <span
                      className={`room-count${getGroupAvailableUnitCount(room) === 1 ? " is-limited" : ""}`}
                      role={getGroupAvailableUnitCount(room) === 1 ? "status" : undefined}
                    >
                      {getAvailabilityLabel(room)}
                    </span>
                  </div>
                  <div className="room-card-content">
                    <p className="eyebrow">{room.code}</p>
                    <h3>{room.name}</h3>
                    <p className="room-card-description">
                      A comfortable room thoughtfully prepared for your stay.
                    </p>
                    <div className="room-facts">
                      <span>
                        <UsersRound aria-hidden="true" size={16} />
                        Up to {room.maxOccupancy} {room.maxOccupancy === 1 ? "guest" : "guests"}
                      </span>
                      <span>
                        <BedDouble aria-hidden="true" size={16} />
                        {room.category === "DORMITORY" ? "Dormitory room" : "Private room"}
                      </span>
                    </div>
                    <div className="room-card-bottom">
                      <div className="room-price">
                        <strong>
                          <span aria-hidden="true">$</span>
                          {formatAmount(room.nightlyRate)}
                        </strong>
                        
                      </div>
                    </div>
                    <div className="room-selection-controls">
                      <button
                        aria-label={`Add ${room.name}`}
                        className="button button-dark room-selection-button"
                        disabled={isAddDisabled}
                        onClick={() => openQuantityDialog(room)}
                        type="button"
                      >
                        Add
                      </button>
                      <span
                        aria-label={`${selectedCount} selected`}
                        aria-live="polite"
                        className="room-selection-count"
                        role="status"
                      >
                        <strong>{selectedCount}</strong> selected
                      </span>
                    </div>
                  </div>
                </article>
                );
              })}
            </div>
            <ReservationSummary
              checkInDate={checkInDate}
              checkOutDate={checkOutDate}
              nights={nights}
              onRemove={(roomId) => updateRoomSelection(
                selectedRoomSelections.filter((selection) => selection.roomId !== roomId),
              )}
              selections={selectedRooms}
              total={selectedNightlyRate * nights}
            >
              {selectedRoomSelections.length > 0 && (
                <>
                  {selectedCapacity < guestCount && (
                    <p className="reservation-capacity-notice">
                      Add enough beds or rooms to accommodate all {guestCount} guests.
                    </p>
                  )}
                  <button
                    className="button button-dark reservation-book-button"
                    disabled={selectedCapacity < guestCount}
                    onClick={continueToBooking}
                    type="button"
                  >
                    Book
                    <ArrowRight aria-hidden="true" size={17} />
                  </button>
                </>
              )}
            </ReservationSummary>
          </div>
        )}
      </section>
      {quantityDialogRoom && (
        <div
          className="room-quantity-dialog-backdrop"
          onClick={(event) => {
            if (event.target === event.currentTarget) setQuantityDialogRoomTypeId(null);
          }}
        >
          <section
            aria-describedby="room-quantity-description"
            aria-labelledby="room-quantity-title"
            aria-modal="true"
            className="room-quantity-dialog"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
          >
            <h2 id="room-quantity-title">
              Select {quantityDialogRoom.category === "DORMITORY" ? "bed" : "room"} quantity
            </h2>
            <p id="room-quantity-description">
              Up to {quantityLimit} {quantityLimit === 1 ? quantityUnit : quantityUnitPlural} available.
            </p>
            <div className="room-quantity-stepper">
              <button
                aria-label={`Decrease ${quantityUnit} quantity`}
                className="room-quantity-step-button"
                disabled={quantityDraft === 0}
                onClick={() => setQuantityDraft((quantity) => Math.max(0, quantity - 1))}
                type="button"
              >
                -
              </button>
              <output aria-label={`${quantityDraft} ${quantityUnitPlural} selected`}>
                {quantityDraft}
              </output>
              <button
                aria-label={`Increase ${quantityUnit} quantity`}
                className="room-quantity-step-button"
                disabled={quantityDraft >= quantityLimit}
                onClick={() => setQuantityDraft((quantity) => Math.min(quantityLimit, quantity + 1))}
                type="button"
              >
                +
              </button>
            </div>
            <div className="room-quantity-dialog-actions">
              <button
                className="room-quantity-cancel"
                onClick={() => setQuantityDialogRoomTypeId(null)}
                type="button"
              >
                Cancel
              </button>
              <button
                className="button button-dark"
                onClick={saveQuantitySelection}
                type="button"
              >
                Done
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
