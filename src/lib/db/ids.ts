import "server-only";
import { ObjectId } from "mongodb";

/**
 * Turns a string into an ObjectId, or returns null if it is not a valid id.
 * Only accepts strings, so objects like { "$ne": null } are rejected.
 */
export function toObjectId(id: unknown): ObjectId | null {
  if (typeof id !== "string" || !/^[a-f0-9]{24}$/i.test(id)) return null;
  return new ObjectId(id);
}
