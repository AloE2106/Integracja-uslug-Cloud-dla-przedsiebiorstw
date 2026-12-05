import "server-only";
import { FieldValue } from "firebase-admin/firestore";
import { db } from "./firebase";
import type { City } from "./locations";

const collection = (userId: string) =>
  db.collection("users").doc(userId).collection("favorites");

export async function listFavorites(userId: string) {
  const snap = await collection(userId).get();
  return snap.docs
    .map((doc) => ({
      id: doc.id,
      ...(doc.data() as Omit<City, "id">),
    }))
    .sort((a, b) => String(a.cityName ?? "").localeCompare(String(b.cityName ?? ""), "pl"));
}

export async function addFavorite(userId: string, city: City) {
  const id = String(city.id);
  await collection(userId).doc(id).set({
    cityName: city.cityName,
    country: city.country,
    latitude: city.latitude,
    longitude: city.longitude,
    addedAt: FieldValue.serverTimestamp(),
  });
  return id;
}

export async function removeFavorite(userId: string, id: string) {
  await collection(userId).doc(id).delete();
}
