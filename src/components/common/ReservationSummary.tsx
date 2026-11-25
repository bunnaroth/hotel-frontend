import { BedDouble, Moon, Trash2 } from "lucide-react";
import type { ReactNode } from "react";
import type { AvailableRoom } from "../../types/api";
import { formatDate } from "../../utils/dates";
import { formatAmount } from "../../utils/formatters";

interface ReservationSummarySelection {
  room: AvailableRoom;
  quantity: number;
}

interface ReservationSummaryProps {
  checkInDate: string;
  checkOutDate: string;
  nights: number;
  selections: ReservationSummarySelection[];
  total: number;
  onRemove?: (roomId: number) => void;
  children?: ReactNode;
}

export default function ReservationSummary({
  checkInDate,
  checkOutDate,
  nights,
  selections,
  total,
  onRemove,
  children,
}: ReservationSummaryProps) {
  return (
    <aside
      aria-label="Reservation Summary"
      className={`room-reservation-summary ${selections.length === 0 ? "is-empty" : ""}`}
    >
      {selections.length === 0 ? (
        <div className="reservation-summary-empty">
          <BedDouble aria-hidden="true" size={30} />
          <p>No Accommodations Added</p>
        </div>
      ) : (
        <>
          <h2>Reservation Summary</h2>
          <div className="reservation-stay-details">
            <p className="reservation-summary-dates">
              <span className="reservation-summary-dates-desktop">
                <span>Check-in {formatDate(checkInDate)}</span>
                <span>Check-out {formatDate(checkOutDate)}</span>
              </span>
              <span className="reservation-summary-dates-mobile">
                {formatDate(checkInDate)} – {formatDate(checkOutDate)}
              </span>
            </p>
            <p className="reservation-summary-nights">
              <Moon aria-hidden="true" size={16} />
              {nights} {nights === 1 ? "Night" : "Nights"}
            </p>
          </div>
          <ul className="reservation-room-list">
            {selections.map(({ room, quantity }, index) => (
              <li key={room.roomId}>
                <span>
                  {room.roomTypeName}
                  {room.category === "DORMITORY"
                    ? ` · ${quantity} ${quantity === 1 ? "bed" : "beds"}`
                    : ""}
                </span>
                {onRemove && (
                  <button
                    aria-label={`Remove ${room.roomTypeName} selection ${index + 1}`}
                    className="reservation-remove-button"
                    onClick={() => onRemove(room.roomId)}
                    type="button"
                  >
                    <Trash2 aria-hidden="true" size={17} />
                  </button>
                )}
              </li>
            ))}
          </ul>
          <div className="reservation-summary-total">
            <span>Total</span>
            <strong>
              <span className="reservation-summary-currency-code">USD </span>
              <span className="reservation-summary-currency-symbol">$</span>
              {formatAmount(total)}
            </strong>
          </div>
          {children}
        </>
      )}
    </aside>
  );
}
