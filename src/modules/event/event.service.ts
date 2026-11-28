import { AppError } from "../../utils/AppError.js";
import { pool } from "../../config/db.js";

type CreateEventInput = {
  title: string;
  description: string;
  category: string;
  date: string;
  location: string;
  total_seats: number;
  price: number;
};

export const createEvent = async (
  input: CreateEventInput,
  organizerId: number,
) => {
  const result = await pool.query(
    `INSERT INTO events
       (title, description, category, date, location, total_seats, available_seats, price, organizer_id)
     VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
     RETURNING *`,
    [
      input.title,
      input.description,
      input.category,
      input.date,
      input.location,
      input.total_seats,
      input.price,
      organizerId,
    ],
  );
  return result.rows[0];
};

export const getAllEvents = async (search?: string) => {
  if (search) {
    const result = await pool.query(
      `SELECT * FROM events
       WHERE title ILIKE $1 OR description ILIKE $1
       ORDER BY created_at DESC`,
      [`%${search}%`],
    );
    return result.rows;
  }

  const result = await pool.query(
    "SELECT * FROM events ORDER BY created_at DESC",
  );
  return result.rows;
};

export const getEventById = async (id: number) => {
  const result = await pool.query(
    `SELECT e.*, u.name AS organizer_name, u.email AS organizer_email
     FROM events e
     JOIN users u ON u.id = e.organizer_id
     WHERE e.id = $1`,
    [id],
  );

  const row = result.rows[0];
  if (!row) {
    throw new AppError(404, "Event not found");
  }

  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    date: row.date,
    location: row.location,
    total_seats: row.total_seats,
    available_seats: row.available_seats,
    price: row.price,
    organizer_id: row.organizer_id,
    organizer: {
      id: row.organizer_id,
      name: row.organizer_name,
      email: row.organizer_email,
    },
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
};

export const updateEvent = async (
  id: number,
  userId: number,
  updates: Record<string, unknown>,
) => {
  // 1. Exists? → 404
  const existing = await pool.query(
    "SELECT organizer_id FROM events WHERE id = $1",
    [id],
  );
  const event = existing.rows[0];
  if (!event) {
    throw new AppError(404, "Event not found");
  }

  // 2. Owner? → 403
  if (event.organizer_id !== userId) {
    throw new AppError(403, "You can only update your own events");
  }

  // 3. Build "SET title = $1, total_seats = $2, ..." from the fields that were sent.
  // Column names come only from UPDATABLE_FIELDS in the controller; values are parameters.
  const setParts: string[] = [];
  const values: unknown[] = [];

  for (const [field, value] of Object.entries(updates)) {
    values.push(value);
    setParts.push(`${field} = $${values.length}`);
  }

  // 4. Seat rule: only when total_seats changes
  if (typeof updates.total_seats === "number") {
    const soldResult = await pool.query(
      `SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold
       FROM bookings
       WHERE event_id = $1 AND status = 'confirmed'`,
      [id],
    );
    const sold: number = soldResult.rows[0].sold;
    const available = updates.total_seats - sold;

    if (available < 0) {
      throw new AppError(
        400,
        `Total seats cannot be lower than tickets already sold (${sold})`,
      );
    }

    values.push(available);
    setParts.push(`available_seats = $${values.length}`);
  }

  // 5. Always refresh updated_at
  setParts.push("updated_at = NOW()");

  values.push(id);
  const result = await pool.query(
    `UPDATE events SET ${setParts.join(", ")} WHERE id = $${values.length} RETURNING *`,
    values,
  );

  return result.rows[0];
};

export const deleteEvent = async (id: number, userId: number) => {
  // 1. Exists? → 404
  const existing = await pool.query(
    "SELECT organizer_id FROM events WHERE id = $1",
    [id],
  );
  const event = existing.rows[0];
  if (!event) {
    throw new AppError(404, "Event not found");
  }

  // 2. Owner? → 403
  if (event.organizer_id !== userId) {
    throw new AppError(403, "You can only delete your own events");
  }

  // 3. Any confirmed bookings? → 400
  const confirmed = await pool.query(
    "SELECT 1 FROM bookings WHERE event_id = $1 AND status = 'confirmed' LIMIT 1",
    [id],
  );
  if (confirmed.rows.length > 0) {
    throw new AppError(
      400,
      "Cannot delete an event that has confirmed bookings",
    );
  }

  // 4. Delete. Cancelled bookings are removed by ON DELETE CASCADE
  await pool.query("DELETE FROM events WHERE id = $1", [id]);
};
