import { useEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import {
  ArrowRight,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Users,
  X,
} from "lucide-react";
import {
  isValidStay,
  todayDateInputValue,
} from "../../utils/dates";

export interface StaySearchValues {
  checkInDate: string;
  checkOutDate: string;
  guestCount: number;
}

interface StaySearchFormProps {
  initialValues?: Partial<StaySearchValues>;
  onSearch: (values: StaySearchValues) => void;
  compact?: boolean;
  renderTrailingControl?: (closeSearchPopovers: () => void) => ReactNode;
}

type DateField = "checkIn" | "checkOut";

const weekdays = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const dateFormatter = new Intl.DateTimeFormat("en", {
  month: "short",
  day: "numeric",
  year: "numeric",
});
const monthFormatter = new Intl.DateTimeFormat("en", {
  month: "long",
  year: "numeric",
});

function parseDate(value: string): Date {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function toDateValue(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function shiftMonth(date: Date, amount: number): Date {
  return new Date(date.getFullYear(), date.getMonth() + amount, 1);
}

function getCalendarDays(month: Date): Date[] {
  const firstDay = startOfMonth(month);
  const gridStart = new Date(
    firstDay.getFullYear(),
    firstDay.getMonth(),
    1 - firstDay.getDay(),
  );
  return Array.from(
    { length: 42 },
    (_, index) => new Date(
      gridStart.getFullYear(),
      gridStart.getMonth(),
      gridStart.getDate() + index,
    ),
  );
}

function displayDate(value: string): string {
  return value ? dateFormatter.format(parseDate(value)) : "Select date";
}

export default function StaySearchForm({
  initialValues,
  onSearch,
  compact = false,
  renderTrailingControl,
}: StaySearchFormProps) {
  const [checkInDate, setCheckInDate] = useState(initialValues?.checkInDate ?? "");
  const [checkOutDate, setCheckOutDate] = useState(initialValues?.checkOutDate ?? "");
  const [guestCount, setGuestCount] = useState(initialValues?.guestCount || 1);
  const [dateError, setDateError] = useState("");
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [guestSelectorOpen, setGuestSelectorOpen] = useState(false);
  const [activeDate, setActiveDate] = useState<DateField>("checkIn");
  const [displayMonth, setDisplayMonth] = useState(() => {
    const initialDate = initialValues?.checkInDate
      ? parseDate(initialValues.checkInDate)
      : new Date();
    return startOfMonth(initialDate);
  });
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    setCheckInDate(initialValues?.checkInDate ?? "");
    setCheckOutDate(initialValues?.checkOutDate ?? "");
    setGuestCount(initialValues?.guestCount ?? 1);
    setCalendarOpen(false);
    setGuestSelectorOpen(false);
    const initialDate = initialValues?.checkInDate
      ? parseDate(initialValues.checkInDate)
      : new Date();
    setDisplayMonth(startOfMonth(initialDate));
  }, [initialValues?.checkInDate, initialValues?.checkOutDate, initialValues?.guestCount]);

  useEffect(() => {
    if (!calendarOpen && !guestSelectorOpen) return;

    function closeOnOutsideClick(event: PointerEvent) {
      if (event.target instanceof Node && !formRef.current?.contains(event.target)) {
        setCalendarOpen(false);
        setGuestSelectorOpen(false);
      }
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setCalendarOpen(false);
        setGuestSelectorOpen(false);
      }
    }

    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [calendarOpen, guestSelectorOpen]);

  const secondMonth = shiftMonth(displayMonth, 1);
  const today = todayDateInputValue();
  const todayDate = parseDate(today);
  const canGoToPreviousMonth = displayMonth.getFullYear() > todayDate.getFullYear()
    || (displayMonth.getFullYear() === todayDate.getFullYear()
      && displayMonth.getMonth() > todayDate.getMonth());

  function changeGuestCount(nextGuestCount: number) {
    setGuestCount(nextGuestCount);
    if (isValidStay(checkInDate, checkOutDate) && checkInDate >= today) {
      onSearch({ checkInDate, checkOutDate, guestCount: nextGuestCount });
    }
  }

  function selectGuestCount(nextGuestCount: number) {
    changeGuestCount(nextGuestCount);
    setGuestSelectorOpen(false);
  }

  function openCalendar(field: DateField) {
    setGuestSelectorOpen(false);
    const resolvedField = field === "checkOut" && !checkInDate ? "checkIn" : field;
    const selectedDate = resolvedField === "checkOut"
      ? checkOutDate || checkInDate
      : checkInDate;
    const calendarDate = selectedDate && selectedDate >= today ? parseDate(selectedDate) : todayDate;
    setActiveDate(resolvedField);
    setDisplayMonth(startOfMonth(calendarDate));
    setCalendarOpen(true);
  }

  function selectDate(date: Date) {
    const selectedValue = toDateValue(date);
    setDateError("");

    if (activeDate === "checkIn") {
      setCheckInDate(selectedValue);
      if (checkOutDate && selectedValue >= checkOutDate) setCheckOutDate("");
      setActiveDate("checkOut");
      setDisplayMonth(startOfMonth(date));
      return;
    }

    if (!checkInDate || selectedValue <= checkInDate || checkInDate < today) {
      setCheckInDate(selectedValue);
      setCheckOutDate("");
      setActiveDate("checkOut");
      setDisplayMonth(startOfMonth(date));
      return;
    }

    setCheckOutDate(selectedValue);
    setCalendarOpen(false);
    if (isValidStay(checkInDate, selectedValue) && checkInDate >= today) {
      onSearch({ checkInDate, checkOutDate: selectedValue, guestCount });
    }
  }

  function renderMonth(month: Date, monthPosition: "first" | "second") {
    const monthValue = month.getMonth();
    const selectedStart = checkInDate;
    const selectedEnd = checkOutDate;

    return (
      <section
        aria-label={monthFormatter.format(month)}
        className="date-calendar-month"
        key={`${month.getFullYear()}-${monthValue}`}
      >
        <div className="date-calendar-month-heading">
          {monthPosition === "first" && (
            <button
              aria-label="Previous month"
              className="date-calendar-month-nav"
              disabled={!canGoToPreviousMonth}
              onClick={() => setDisplayMonth((current) => shiftMonth(current, -1))}
              type="button"
            >
              <ChevronLeft aria-hidden="true" size={18} />
            </button>
          )}
          <h3 className="date-calendar-month-title">{monthFormatter.format(month)}</h3>
          {monthPosition === "second" && (
            <button
              aria-label="Next month"
              className="date-calendar-month-nav"
              onClick={() => setDisplayMonth((current) => shiftMonth(current, 1))}
              type="button"
            >
              <ChevronRight aria-hidden="true" size={18} />
            </button>
          )}
          {monthPosition === "first" && (
            <button
              aria-label="Next month"
              className="date-calendar-month-nav date-calendar-mobile-next"
              onClick={() => setDisplayMonth((current) => shiftMonth(current, 1))}
              type="button"
            >
              <ChevronRight aria-hidden="true" size={18} />
            </button>
          )}
        </div>
        <div aria-hidden="true" className="date-calendar-weekdays">
          {weekdays.map((weekday) => <span key={weekday}>{weekday}</span>)}
        </div>
        <div className="date-calendar-days">
          {getCalendarDays(month).map((date) => {
            const value = toDateValue(date);
            if (date.getMonth() !== monthValue) {
              return <span aria-hidden="true" className="date-calendar-day-empty" key={value} />;
            }
            const isSelected = value === selectedStart || value === selectedEnd;
            const isInRange = Boolean(selectedStart && selectedEnd && value > selectedStart && value < selectedEnd);
            const isDisabled = value < today || (activeDate === "checkOut" && value <= selectedStart);
            const classes = [
              "date-calendar-day",
              isSelected ? "is-selected" : "",
              isInRange ? "is-in-range" : "",
              value === today ? "is-today" : "",
            ].filter(Boolean).join(" ");

            return (
              <button
                aria-label={`Choose ${value}`}
                aria-pressed={isSelected}
                className={classes}
                disabled={isDisabled}
                key={value}
                onClick={() => selectDate(date)}
                type="button"
              >
                {date.getDate()}
              </button>
            );
          })}
        </div>
      </section>
    );
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isValidStay(checkInDate, checkOutDate) || checkInDate < todayDateInputValue()) {
      setDateError("Choose a check-in date that is today or later and a later check-out date.");
      return;
    }

    setDateError("");
    setCalendarOpen(false);
    onSearch({ checkInDate, checkOutDate, guestCount });
  }

  const trailingControl = renderTrailingControl?.(() => {
    setCalendarOpen(false);
    setGuestSelectorOpen(false);
  });

  return (
    <form
      aria-label="Search available stays"
      className={compact ? "stay-search stay-search-compact" : "stay-search"}
      onSubmit={submitSearch}
      ref={formRef}
    >
      <div className="search-field date-search-field">
        <button
          aria-expanded={calendarOpen && activeDate === "checkIn"}
          aria-haspopup="dialog"
          aria-label={`Check-in date: ${displayDate(checkInDate)}`}
          className={`date-picker-trigger${checkInDate ? "" : " is-empty"}`}
          onClick={() => openCalendar("checkIn")}
          type="button"
        >
          <CalendarDays aria-hidden="true" size={18} />
          <span>{displayDate(checkInDate)}</span>
          <ChevronDown aria-hidden="true" className="date-picker-chevron" size={16} />
        </button>
      </div>
      <ArrowRight aria-hidden="true" className="search-date-range-arrow" size={18} />
      <div className="search-field date-search-field">
        <button
          aria-expanded={calendarOpen && activeDate === "checkOut"}
          aria-haspopup="dialog"
          aria-label={`Check-out date: ${displayDate(checkOutDate)}`}
          className={`date-picker-trigger${checkOutDate ? "" : " is-empty"}`}
          onClick={() => openCalendar("checkOut")}
          type="button"
        >
          <CalendarDays aria-hidden="true" size={18} />
          <span>{displayDate(checkOutDate)}</span>
          <ChevronDown aria-hidden="true" className="date-picker-chevron" size={16} />
        </button>
      </div>
      <div className={`search-field search-guests${trailingControl ? " has-trailing-control" : ""}`}>
        <button
          aria-expanded={guestSelectorOpen}
          aria-haspopup="dialog"
          aria-label={`Number of guests: ${guestCount} ${guestCount === 1 ? "guest" : "guests"}`}
          className="guest-picker-trigger"
          onClick={() => {
            setCalendarOpen(false);
            setGuestSelectorOpen((isOpen) => !isOpen);
          }}
          type="button"
        >
          <Users aria-hidden="true" size={18} />
          <span>{guestCount} {guestCount === 1 ? "guest" : "guests"}</span>
          <ChevronDown aria-hidden="true" className="date-picker-chevron" size={16} />
        </button>
        {trailingControl}
      </div>
      {guestSelectorOpen && (
        <div
          aria-label="Choose number of guests"
          className="guest-picker-popover"
          role="dialog"
        >
          <div className="date-picker-header">
            <div>
              <p className="eyebrow">Plan your stay</p>
              <strong>Select guests</strong>
            </div>
            <button
              aria-label="Close guest selector"
              className="date-picker-close"
              onClick={() => setGuestSelectorOpen(false)}
              type="button"
            >
              <X aria-hidden="true" size={18} />
            </button>
          </div>
          <div aria-label="Number of guests" className="guest-count-options" role="group">
            {Array.from({ length: 8 }, (_, index) => index + 1).map((count) => (
              <button
                aria-pressed={guestCount === count}
                className={`guest-count-option${guestCount === count ? " is-selected" : ""}`}
                key={count}
                onClick={() => selectGuestCount(count)}
                type="button"
              >
                {count} {count === 1 ? "guest" : "guests"}
              </button>
            ))}
          </div>
          <p className="date-picker-hint">Choose how many guests will stay.</p>
        </div>
      )}
      {calendarOpen && (
        <div
          aria-label="Choose your stay dates"
          className="date-picker-popover"
          role="dialog"
        >
          <div className="date-picker-header">
            <div>
              <p className="eyebrow">Plan your stay</p>
              <strong>{activeDate === "checkIn" ? "Select check-in" : "Select check-out"}</strong>
            </div>
            <button
              aria-label="Close calendar"
              className="date-picker-close"
              onClick={() => setCalendarOpen(false)}
              type="button"
            >
              <X aria-hidden="true" size={18} />
            </button>
          </div>
          <div className="date-picker-months">
            {renderMonth(displayMonth, "first")}
            {renderMonth(secondMonth, "second")}
          </div>
          <p className="date-picker-hint">
            {activeDate === "checkIn"
              ? "Choose your arrival date. You can change it anytime."
              : "Choose a check-out date after your arrival."}
          </p>
        </div>
      )}
      {dateError && (
        <p className="search-error" role="alert">
          {dateError}
        </p>
      )}
    </form>
  );
}
