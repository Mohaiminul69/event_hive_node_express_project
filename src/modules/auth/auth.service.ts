import bcrypt from "bcrypt";
import { pool } from "../../config/db.js";
import { AppError } from "../../utils/AppError.js";
import jwt, { type SignOptions } from "jsonwebtoken";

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

export const login = async (email: string, password: string) => {
  // Find the user. This time we DO select the password, to compare it.
  const result = await pool.query(
    "SELECT id, name, email, password, role FROM users WHERE email = $1",
    [email],
  );
  const user = result.rows[0];

  // Wrong email → 401
  if (!user) {
    throw new AppError(401, "Invalid email or password");
  }

  // Wrong password → 401 (same message!)
  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    throw new AppError(401, "Invalid email or password");
  }

  // Create the token. The payload is exactly what the spec says: { id, role }
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not set");
  }

  const token = jwt.sign({ id: user.id, role: user.role }, secret, {
    expiresIn: (process.env.JWT_EXPIRES_IN || "7d") as SignOptions["expiresIn"],
  });

  // Send back the user WITHOUT the password
  return {
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  };
};
