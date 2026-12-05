import "server-only";
import { createHash } from "node:crypto";
import { FieldValue } from "firebase-admin/firestore";
import { db } from "./firebase";
export type UserRecord = {
  username: string;
  usernameLower: string;
  passwordHash: string;
};

export class UsernameTakenError extends Error {}

function usernameDocId(username: string): string {
  return createHash("sha256")
    .update(username.trim().toLowerCase())
    .digest("hex");
}

export async function createUser(
  username: string,
  passwordHash: string
) {
  const cleanUsername = username.trim();
  const usernameLower = cleanUsername.toLowerCase();
  const userRef = db.collection("users").doc();
  const usernameRef = db.collection("usernameIndex").doc(usernameDocId(cleanUsername));

  await db.runTransaction(async (tx) => {
    const existing = await tx.get(usernameRef);
    if (existing.exists) throw new UsernameTakenError("Nazwa użytkownika zajęta");

    tx.create(userRef, {
      username: cleanUsername,
      usernameLower,
      passwordHash,
      createdAt: FieldValue.serverTimestamp(),
    });
    tx.create(usernameRef, { userId: userRef.id });
  });

  return { id: userRef.id, username: cleanUsername };
}

export async function findUserByUsername(username: string) {
  const idx = await db.collection("usernameIndex").doc(usernameDocId(username)).get();
  const userId = idx.get("userId") as string | undefined;
  if (!userId) return null;
  return getUserById(userId);
}

export async function getUserById(id: string) {
  const snap = await db.collection("users").doc(id).get();
  if (!snap.exists) return null;
  return { id: snap.id, ...(snap.data() as UserRecord) };
}