import { AppError } from "../lib/appError";
import { hashPassword } from "../lib/bcrypt";
import { createUser, findUserByEmail } from "../respositories/auth.respository";
import { registerSchema } from "../validations/auth.validation";

export async function registerUser(
  name: string,
  email: string,
  password: string,
) {
  const parsedPayload = registerSchema.safeParse({ name, email, password });

  // sanitize user inputs
  if (!parsedPayload.success) {
    const fieldError = parsedPayload.error.flatten().fieldErrors;
    const errorMessages = Object.values(fieldError).flat().join(". ");
    throw new AppError(400, errorMessages);
  }

  // normalized email again uppercase values
  const normalizedEmail = parsedPayload.data.email.toLowerCase();

  // find user with the same email in db
  const existingUser = await findUserByEmail(normalizedEmail);

  // return error is user with email already exist
  if (existingUser) {
    throw new AppError(400, "User with email already exist");
  }

  // hash user password
  const hashedPassword = await hashPassword(parsedPayload.data.password);

  // create user
  await createUser(
    (name = parsedPayload.data.name),
    normalizedEmail,
    hashedPassword,
  );
}
