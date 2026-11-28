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

export const getMyBookings = async (userId: number) => {
  const result = await pool.query(
    `SELECT b.id, b.tickets_booked, b.total_price, b.status, b.created_at,
            e.id AS event_id, e.title AS event_title,
            e.date AS event_date, e.location AS event_location
     FROM bookings b
     JOIN events e ON e.id = b.event_id
     WHERE b.attendee_id = $1
     ORDER BY b.created_at DESC, b.id DESC`,
    [userId],
  );

  // Reshape each flat row into the spec's format with a nested "event" object
  return result.rows.map((row) => ({
    id: row.id,
    event: {
      id: row.event_id,
      title: row.event_title,
      date: row.event_date,
      location: row.event_location,
    },
    tickets_booked: row.tickets_booked,
    total_price: row.total_price,
    status: row.status,
    created_at: row.created_at,
  }));
};
