import { pool } from "../../config/db.js";
import { AppError } from "../../utils/AppError.js";

export const createBooking = async (
  userId: number,
  eventId: number,
  ticketsBooked: number,
) => {
  // A transaction needs one dedicated connection for all its queries
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Lock the event row until COMMIT/ROLLBACK, so two people
    // can't book the last seats at the same time
    const eventResult = await client.query(
      "SELECT organizer_id, date, available_seats, price FROM events WHERE id = $1 FOR UPDATE",
      [eventId],
    );
    const event = eventResult.rows[0];

    // Rule 1 → 404
    if (!event) {
      throw new AppError(404, "Event not found");
    }
    // Rule 2 → 403
    if (event.organizer_id === userId) {
      throw new AppError(
        403,
        "Organizers cannot book tickets for their own events",
      );
    }
    // Rule 3 → 400
    if (new Date(event.date).getTime() <= Date.now()) {
      throw new AppError(
        400,
        "Cannot book tickets for an event that has already passed",
      );
    }
    // Rule 4 → 400
    if (event.available_seats < ticketsBooked) {
      throw new AppError(400, "Insufficient available seats for this event");
    }

    // Rule 6a: take the seats
    await client.query(
      `UPDATE events
       SET available_seats = available_seats - $1, updated_at = NOW()
       WHERE id = $2`,
      [ticketsBooked, eventId],
    );

    // Rules 5 + 6b: insert the booking. Postgres calculates the price exactly.
    // $3 is used twice, so we state its type (::int) — otherwise Postgres
    // guesses two different types for it and throws an error
    const bookingResult = await client.query(
      `INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price)
       VALUES ($1, $2, $3::int, $3::int * $4::numeric)
       RETURNING *`,
      [eventId, userId, ticketsBooked, event.price],
    );

    await client.query("COMMIT");
    return bookingResult.rows[0];
  } catch (err) {
    await client.query("ROLLBACK"); // undo everything since BEGIN
    throw err; // the error middleware still sends the right response
  } finally {
    client.release(); // ALWAYS give the connection back to the pool
  }
};
