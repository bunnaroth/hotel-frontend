import { useEffect, useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, LockKeyhole, ShieldCheck } from "lucide-react";
import { useFieldArray, useForm } from "react-hook-form";
import type { UseFormRegister } from "react-hook-form";
import { Link, useSearchParams } from "react-router-dom";
import { z } from "zod";
import ReservationSummary from "../../components/common/ReservationSummary";
import { getApiErrorMessage, createCheckoutSession, createReservation, searchAvailability } from "../../services/api";
import type { AvailableRoom, PendingBooking, ReservationResponse } from "../../types/api";
import { countNights, isValidStay } from "../../utils/dates";
import { getAvailableUnitCount } from "../../utils/availability";
import { readPendingBooking, rememberPendingBooking } from "../../utils/pendingBooking";
import { parseRoomSelections, serializeRoomSelections } from "../../utils/roomSelection";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const guestSchema = z
  .object({
    firstName: z.string().max(100).refine((value) => value.trim().length > 0, "Enter a first name."),
    lastName: z.string().max(100).refine((value) => value.trim().length > 0, "Enter a last name."),
    email: z
      .string()
      .max(254, "Email must be 254 characters or fewer.")
      .refine((value) => !value.trim() || emailPattern.test(value.trim()), "Enter a valid email address."),
    phoneNumber: z.string().max(40, "Phone number must be 40 characters or fewer."),
  })
  .superRefine((guest, context) => {
    if (!guest.email.trim() && !guest.phoneNumber.trim()) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Add an email address or phone number.",
        path: ["email"],
      });
    }
  });

const bookingSchema = z.object({
  primaryGuest: guestSchema,
  additionalGuests: z.array(guestSchema),
});

type BookingFormValues = z.infer<typeof bookingSchema>;
type GuestFieldErrors = Partial<
  Record<keyof BookingFormValues["primaryGuest"], { message?: string }>
>;

const emptyGuest = { firstName: "", lastName: "", email: "", phoneNumber: "" };

interface SelectedRoom {
  room: AvailableRoom;
  roomId: number;
  quantity: number;
}

function normalizeGuest(guest: BookingFormValues["primaryGuest"]) {
  return {
    firstName: guest.firstName.trim(),
    lastName: guest.lastName.trim(),
    email: guest.email.trim() || null,
    phoneNumber: guest.phoneNumber.trim() || null,
  };
}

function guestFieldError(
  errors: GuestFieldErrors | undefined,
  field: keyof BookingFormValues["primaryGuest"],
) {
  return errors?.[field]?.message;
}

function GuestFields({
  prefix,
  errors,
  register,
  title,
}: {
  prefix: `primaryGuest` | `additionalGuests.${number}`;
  errors: GuestFieldErrors | undefined;
  register: UseFormRegister<BookingFormValues>;
  title: string;
}) {
  return (
    <fieldset className="guest-fieldset">
      <legend>{title}</legend>
      <div className="form-grid">
        <label className="form-field">
          <span>First name</span>
          <input autoComplete="given-name" {...register(`${prefix}.firstName`)} />
          {guestFieldError(errors, "firstName") && (
            <small className="field-error">{guestFieldError(errors, "firstName")}</small>
          )}
        </label>
        <label className="form-field">
          <span>Last name</span>
          <input autoComplete="family-name" {...register(`${prefix}.lastName`)} />
          {guestFieldError(errors, "lastName") && (
            <small className="field-error">{guestFieldError(errors, "lastName")}</small>
          )}
        </label>
        <label className="form-field">
          <span>Email address</span>
          <input autoComplete="email" inputMode="email" type="email" {...register(`${prefix}.email`)} />
          {guestFieldError(errors, "email") && (
            <small className="field-error">{guestFieldError(errors, "email")}</small>
          )}
        </label>
        <label className="form-field">
          <span>Phone number</span>
          <input autoComplete="tel" inputMode="tel" type="tel" {...register(`${prefix}.phoneNumber`)} />
          {guestFieldError(errors, "phoneNumber") && (
            <small className="field-error">{guestFieldError(errors, "phoneNumber")}</small>
          )}
        </label>
      </div>
    </fieldset>
  );
}

export default function BookingPage() {
  const [searchParams] = useSearchParams();
  const roomSelectionsParameter = searchParams.get("roomSelections");
  const roomIdsParameter = searchParams.get("roomIds");
  const legacyRoomIdParameter = searchParams.get("roomId");
  const roomSelections = useMemo(
    () => parseRoomSelections(
      roomSelectionsParameter,
      roomIdsParameter ?? legacyRoomIdParameter,
    ),
    [roomSelectionsParameter, roomIdsParameter, legacyRoomIdParameter],
  );
  const checkInDate = searchParams.get("checkInDate") ?? "";
  const checkOutDate = searchParams.get("checkOutDate") ?? "";
  const guestCount = Number(searchParams.get("guestCount") ?? "1");
  const [rooms, setRooms] = useState<SelectedRoom[]>([]);
  const [isLoadingRoom, setIsLoadingRoom] = useState(true);
  const [roomError, setRoomError] = useState("");
  const [reservation, setReservation] = useState<ReservationResponse | null>(null);
  const [savedPendingBooking] = useState(readPendingBooking);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [storageWarning, setStorageWarning] = useState("");
  const nights = useMemo(() => countNights(checkInDate, checkOutDate), [checkInDate, checkOutDate]);
  const totalNightlyRate = rooms.reduce(
    (total, { room, quantity }) => total
      + Number(room.baseNightlyRate) * (room.category === "DORMITORY" ? quantity : 1),
    0,
  );
  const selectedRoomSummary = rooms
    .map(({ room, quantity }) => room.category === "DORMITORY"
      ? `${quantity} ${quantity === 1 ? "bed" : "beds"} in ${room.roomTypeName}`
      : room.roomTypeName)
    .join(", ") || "Selected rooms";
  const bookingRooms = rooms.map(({ room, quantity }) => ({
    roomId: room.roomId,
    roomTypeName: room.roomTypeName,
    category: room.category,
    imageKey: room.imageKey,
    quantity,
  }));
  const backToRoomsQuery = new URLSearchParams({
    roomSelections: serializeRoomSelections(roomSelections),
    checkInDate,
    checkOutDate,
    guestCount: String(guestCount),
  });
  const savedRoomSelections = savedPendingBooking?.roomSelections
    ?? savedPendingBooking?.roomIds?.map((roomId) => ({ roomId, quantity: 1 }));
  const resumableBooking = savedPendingBooking &&
    savedPendingBooking.checkInDate === checkInDate &&
    savedPendingBooking.checkOutDate === checkOutDate &&
    savedRoomSelections?.length === roomSelections.length &&
    savedRoomSelections.every((selection, index) =>
      selection.roomId === roomSelections[index]?.roomId
      && selection.quantity === roomSelections[index]?.quantity)
    ? savedPendingBooking
    : null;
  const additionalGuestDefaults = useMemo(
    () => Array.from({ length: Math.max(0, guestCount - 1) }, () => ({ ...emptyGuest })),
    [guestCount],
  );
  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<BookingFormValues>({
    resolver: zodResolver(bookingSchema),
    defaultValues: {
      primaryGuest: { ...emptyGuest },
      additionalGuests: additionalGuestDefaults,
    },
  });
  const { fields } = useFieldArray({ control, name: "additionalGuests" });

  useEffect(() => {
    if (
      roomSelections.length === 0 ||
      !isValidStay(checkInDate, checkOutDate) ||
      !Number.isSafeInteger(guestCount) ||
      guestCount < 1
    ) {
      setRoomError("Booking details are incomplete. Search for a room to continue.");
      setIsLoadingRoom(false);
      return;
    }

    const controller = new AbortController();
    setIsLoadingRoom(true);
    searchAvailability(
      { checkInDate, checkOutDate, guestCount: 1, page: 0, size: 100 },
      controller.signal,
    )
      .then((response) => {
        const selectedRooms = roomSelections.map((selection) => {
          const room = response.content.find(
            (availableRoom) => availableRoom.roomId === selection.roomId,
          );
          return room && selection.quantity <= getAvailableUnitCount(room)
            ? { room, ...selection }
            : undefined;
        });
        if (selectedRooms.some((room) => room === undefined)) {
          setRooms([]);
          setRoomError("One or more selected rooms or beds are no longer available for your dates. Please search again.");
          return;
        }
        const availableRooms = selectedRooms.filter(
          (room): room is SelectedRoom => room !== undefined,
        );
        const capacity = availableRooms.reduce(
          (total, { room, quantity }) => total
            + (room.category === "DORMITORY" ? quantity : room.maxOccupancy),
          0,
        );
        if (capacity < guestCount) {
          setRooms([]);
          setRoomError("The selected rooms or beds do not have enough capacity for your guests. Please choose more.");
          return;
        }
        setRooms(availableRooms);
        setRoomError("");
      })
      .catch((requestError: unknown) => {
        if (!controller.signal.aborted) setRoomError(getApiErrorMessage(requestError));
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoadingRoom(false);
      });

    return () => controller.abort();
  }, [roomSelections, checkInDate, checkOutDate, guestCount]);

  async function beginCheckout(booking: PendingBooking) {
    setFormError("");
    setIsSubmitting(true);
    try {
      try {
        rememberPendingBooking(booking);
      } catch (storageError) {
        if (!(storageError instanceof DOMException)) throw storageError;
        setStorageWarning("Your browser couldn’t remember this reservation for a return visit. Keep your booking reference nearby.");
      }

      const checkout = await createCheckoutSession(booking.reservationId);
      try {
        rememberPendingBooking({
          ...booking,
          totalAmount: checkout.amount,
          currency: checkout.currency.toUpperCase(),
        });
      } catch (storageError) {
        if (!(storageError instanceof DOMException)) throw storageError;
        setStorageWarning("Your browser couldn’t save the full booking summary. Keep your booking reference nearby.");
      }
      window.location.assign(checkout.checkoutUrl);
    } catch (requestError) {
      setFormError(getApiErrorMessage(requestError));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function onSubmit(values: BookingFormValues) {
    setFormError("");
    if (reservation) {
      await beginCheckout({
        reservationId: reservation.id,
        bookingReference: reservation.bookingReference,
        checkInDate,
        checkOutDate,
        roomTypeName: selectedRoomSummary,
        roomSelections,
        rooms: bookingRooms,
        guestCount: reservation.guests.length,
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await createReservation({
        checkInDate,
        checkOutDate,
        roomSelections,
        primaryGuest: normalizeGuest(values.primaryGuest),
        additionalGuests: values.additionalGuests.map(normalizeGuest),
      });
      setReservation(created);
      const pendingBooking: PendingBooking = {
        reservationId: created.id,
        bookingReference: created.bookingReference,
        checkInDate,
        checkOutDate,
        roomTypeName: selectedRoomSummary,
        roomSelections,
        rooms: bookingRooms,
        guestCount: created.guests.length,
      };
      setIsSubmitting(false);
      await beginCheckout(pendingBooking);
    } catch (requestError) {
      setFormError(getApiErrorMessage(requestError));
      setIsSubmitting(false);
    }
  }

  if (isLoadingRoom) {
    return (
      <div className="page-section container">
        <div className="loading-state" role="status">
          <span className="loading-indicator" />
          <p>Confirming room availability…</p>
        </div>
      </div>
    );
  }

  if (roomError || rooms.length === 0) {
    return (
      <section className="page-section container narrow-page">
        <p className="eyebrow">Let’s find your room</p>
        <h1>We can’t continue with this booking.</h1>
        <p className="notice-copy">{roomError || "Room details are unavailable."}</p>
        <Link className="button button-dark" to="/rooms">
          <ArrowLeft aria-hidden="true" size={16} /> Search rooms
        </Link>
      </section>
    );
  }

  return (
    <div className="page-section booking-page">
      <div className="container">
        <Link className="back-link" to={`/rooms?${backToRoomsQuery.toString()}`}>
          <ArrowLeft aria-hidden="true" size={16} /> Back to available rooms
        </Link>
        <div className="booking-layout">
          <section className="booking-form-section">
            <p className="eyebrow">A few details</p>
            <h1>Complete your reservation.</h1>

            {(reservation || (isSubmitting && resumableBooking)) && (
              <div
                aria-live="polite"
                className={`booking-hold-card${isSubmitting ? " is-checkout-loading" : ""}`}
                role={isSubmitting ? "status" : undefined}
              >
                <span aria-hidden="true" className="booking-hold-icon">
                  {isSubmitting
                    ? <span className="booking-hold-spinner" />
                    : <ShieldCheck size={24} />}
                </span>
                <div className="booking-hold-copy">
                  <p className="booking-hold-eyebrow">
                    {isSubmitting ? "A little moment while we get things ready" : "Reservation held"}
                  </p>
                  <strong>{rooms.length === 1 ? "Your room is on hold." : "Your rooms are on hold."}</strong>
                  <p>
                    Booking reference <b>{reservation?.bookingReference ?? resumableBooking?.bookingReference}</b>.{" "}
                    {isSubmitting
                      ? "We’re keeping your stay safe while we prepare secure payment."
                      : "Continue to secure checkout before the hold expires."}
                  </p>
                </div>
                <span className="booking-hold-badge">
                  {isSubmitting ? "SECURE CHECKOUT" : "HOLD ACTIVE"}
                </span>
              </div>
            )}
            {resumableBooking && !reservation && (
              <div className="notice notice-warning">
                <strong>Your pending reservation is ready to resume.</strong>
                <p>
                  Booking reference <b>{resumableBooking.bookingReference}</b>. Continue to
                  secure checkout while your room hold is active.
                </p>
                <button
                  className="button button-dark"
                  disabled={isSubmitting}
                  onClick={() => beginCheckout(resumableBooking)}
                  type="button"
                >
                  {isSubmitting ? "Preparing secure checkout…" : "Retry secure payment"}
                </button>
              </div>
            )}
            {storageWarning && <p className="notice notice-warning">{storageWarning}</p>}
            {formError && (
              <div className="notice notice-error" role="alert">
                <strong>We couldn’t continue to payment.</strong>
                <p>{formError}</p>
              </div>
            )}

            {!resumableBooking && (
              <form className="booking-form" onSubmit={handleSubmit(onSubmit)}>
                <GuestFields
                  errors={errors.primaryGuest}
                  prefix="primaryGuest"
                  register={register}
                  title="Primary guest"
                />
                {fields.map((field, index) => (
                  <GuestFields
                    errors={errors.additionalGuests?.[index]}
                    key={field.id}
                    prefix={`additionalGuests.${index}`}
                    register={register}
                    title={`Guest ${index + 2}`}
                  />
                ))}

                {errors.additionalGuests?.root?.message && (
                  <p className="field-error" role="alert">{errors.additionalGuests.root.message}</p>
                )}
                <div className="secure-note">
                  <ShieldCheck aria-hidden="true" size={18} />
                  <p>
                    Your contact details are used to manage this reservation.
                  </p>
                </div>
                <button className="button button-dark booking-submit" disabled={isSubmitting} type="submit">
                  {isSubmitting ? "Preparing secure checkout…" : reservation ? "Retry secure payment" : "Continue to payment"}
                  {!isSubmitting && <LockKeyhole aria-hidden="true" size={16} />}
                </button>
              </form>
            )}
          </section>
          <ReservationSummary
            checkInDate={checkInDate}
            checkOutDate={checkOutDate}
            nights={nights}
            selections={rooms}
            total={totalNightlyRate * nights}
          />
        </div>
      </div>
    </div>
  );
}
