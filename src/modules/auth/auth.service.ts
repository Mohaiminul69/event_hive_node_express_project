import bcrypt from "bcrypt";
import { pool } from "../../config/db.js";
import { AppError } from "../../utils/AppError.js";

type SignupInput = {
  name: string;
  email: string;
  password: string;
  role: "attendee" | "organizer";
};

export const signup = async (input: SignupInput) => {
  // Email already used? → 409
  const existing = await pool.query("SELECT id FROM users WHERE email = $1", [
    input.email,
  ]);
  if (existing.rows.length > 0) {
    throw new AppError(409, "Email already registered");
  }

  // Hash the password (10 rounds, within the spec's 8–12)
  const hashedPassword = await bcrypt.hash(input.password, 10);

  // Insert. RETURNING leaves out the password on purpose.
  const result = await pool.query(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role, created_at, updated_at`,
    [input.name, input.email, hashedPassword, input.role],
  );

  return result.rows[0];
};
