import "server-only";
import { createHash } from "node:crypto";
import { FieldValue } from "firebase-admin/firestore";
import { db } from "./firebase";

export type UserRecord = {
  email: string;
  username: string;
  passwordHash: string;
};

export class EmailTakenError extends Error {}

function emailDocId(email: string): string {
  return createHash("sha256").update(email).digest("hex");
}

export async function createUser(
  email: string,
  username: string,
  passwordHash: string
) {
  const userRef = db.collection("users").doc();
  const emailRef = db.collection("emailIndex").doc(emailDocId(email));

  await db.runTransaction(async (tx) => {
    const existing = await tx.get(emailRef);
    if (existing.exists) throw new EmailTakenError("E-mail zajęty");

    tx.create(userRef, {
      email,
      username,
      passwordHash,
      createdAt: FieldValue.serverTimestamp(),
    });
    tx.create(emailRef, { userId: userRef.id });
  });

  return { id: userRef.id, email, username };
}

export async function findUserByEmail(email: string) {
  const idx = await db.collection("emailIndex").doc(emailDocId(email)).get();
  const userId = idx.get("userId") as string | undefined;
  if (!userId) return null;
  return getUserById(userId);
}

export async function getUserById(id: string) {
  const snap = await db.collection("users").doc(id).get();
  if (!snap.exists) return null;
  return { id: snap.id, ...(snap.data() as UserRecord) };
}
