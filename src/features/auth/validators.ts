import z from "zod";

export const RegisterUserZod = {
  name: z.string().nonempty("User name cannot be empty").nullable().optional(),
  email: z.email().nonempty("User email cannot be empty").min(5),
  password: z.string().nonempty("User password cannot be empty").min(8, "User password must be at least 8 characters long"),
};
