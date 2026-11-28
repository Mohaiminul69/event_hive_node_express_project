type FieldError = { field: string; message: string };

// partial = false → every field is required (create)
// partial = true  → only check the fields that were sent (update)
export const validateEventFields = (
  body: Record<string, unknown>,
  partial: boolean,
): FieldError[] => {
  const errors: FieldError[] = [];
  const shouldCheck = (field: string) => !partial || body[field] !== undefined;

  for (const field of ["title", "description", "category", "location"]) {
    const value = body[field];
    if (
      shouldCheck(field) &&
      (typeof value !== "string" || value.trim() === "")
    ) {
      errors.push({ field, message: `${field} must be a non-empty string` });
    }
  }

  const date = body.date;
  if (
    shouldCheck("date") &&
    (typeof date !== "string" || isNaN(Date.parse(date)))
  ) {
    errors.push({ field: "date", message: "A valid date is required" });
  }

  const seats = body.total_seats;
  if (
    shouldCheck("total_seats") &&
    (typeof seats !== "number" || !Number.isInteger(seats) || seats <= 0)
  ) {
    errors.push({
      field: "total_seats",
      message: "Total seats must be a whole number greater than 0",
    });
  }

  const price = body.price;
  if (shouldCheck("price") && (typeof price !== "number" || price < 0)) {
    errors.push({ field: "price", message: "Price must be 0 or greater" });
  }

  return errors;
};
