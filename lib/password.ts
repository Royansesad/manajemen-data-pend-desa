import bcrypt from "bcryptjs";

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 11);
}

export async function verifyPassword(password: string, digest: string): Promise<boolean> {
  return bcrypt.compare(password, digest);
}
