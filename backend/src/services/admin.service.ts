import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import type {
  AdminCreateUserInput,
  AdminUpdateUserInput,
} from "@drunky/validation";
import { db } from "../database/client";
import {
  auditLogs,
  genderEnum,
  userAvailability,
  userProfiles,
  users,
} from "../database/schema";
import { ApiError } from "../middleware/error";

const adminGenderToProfileGender = {
  male: "man",
  female: "woman",
  non_binary: "nonbinary",
  other: "other",
  prefer_not_to_say: null,
} satisfies Record<
  AdminCreateUserInput["gender"],
  typeof genderEnum.enumValues[number] | null
>;

const isElevatedRole = (role: AdminCreateUserInput["role"]) =>
  role === "admin" || role === "super_admin";

export async function createUserAsAdmin(
  adminId: string,
  input: AdminCreateUserInput
) {
  return db.transaction(async (tx) => {
    const email = input.email.toLowerCase();
    const existing = await tx
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);
    if (existing.length) {
      throw new ApiError(409, "EMAIL_TAKEN", "A user with this email already exists");
    }

    const [actor] = await tx
      .select()
      .from(users)
      .where(eq(users.id, adminId))
      .limit(1);
    if (!actor) {
      throw new ApiError(403, "FORBIDDEN", "Administrator not found");
    }
    if (isElevatedRole(input.role) && actor.role !== "super_admin") {
      throw new ApiError(
        403,
        "FORBIDDEN",
        "Only a Super Admin can create administrators"
      );
    }

    const passwordHash = await bcrypt.hash(input.password, 12);
    const [user] = await tx
      .insert(users)
      .values({
        email,
        passwordHash,
        fullName: input.fullName,
        dateOfBirth: input.dateOfBirth,
        countryCode: input.countryCode.toUpperCase(),
        role: input.role,
        status: input.status,
        emailVerified: input.emailVerified,
        mfaEnabled: false,
      })
      .returning();

    await tx
      .insert(userProfiles)
      .values({
        userId: user.id,
        displayName: input.fullName.split(" ")[0],
        gender: adminGenderToProfileGender[input.gender],
      })
      .onConflictDoNothing();

    await tx
      .insert(userAvailability)
      .values({ userId: user.id })
      .onConflictDoNothing();

    await tx.insert(auditLogs).values({
      actorId: adminId,
      action: "user.create",
      targetType: "user",
      targetId: user.id,
      metadata: { email: user.email, role: user.role },
    });

    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      status: user.status,
      emailVerified: user.emailVerified,
      createdAt: user.createdAt,
    };
  });
}

export async function updateUserAsAdmin(
  adminId: string,
  targetId: string,
  input: AdminUpdateUserInput
) {
  return db.transaction(async (tx) => {
    const [target] = await tx
      .select()
      .from(users)
      .where(eq(users.id, targetId))
      .limit(1);
    if (!target) {
      throw new ApiError(404, "NOT_FOUND", "User not found");
    }

    const [actor] = await tx
      .select()
      .from(users)
      .where(eq(users.id, adminId))
      .limit(1);
    if (!actor) {
      throw new ApiError(403, "FORBIDDEN", "Administrator not found");
    }
    if (target.role === "super_admin" && actor.role !== "super_admin") {
      throw new ApiError(
        403,
        "FORBIDDEN",
        "Only a Super Admin can modify a Super Admin"
      );
    }
    if (targetId === adminId && input.role && input.role !== actor.role) {
      throw new ApiError(400, "INVALID", "You cannot change your own role");
    }
    if (input.role && isElevatedRole(input.role) && actor.role !== "super_admin") {
      throw new ApiError(
        403,
        "FORBIDDEN",
        "Only a Super Admin can assign administrator roles"
      );
    }

    const updates: Partial<typeof users.$inferInsert> = {};
    if (input.email !== undefined) updates.email = input.email.toLowerCase();
    if (input.fullName !== undefined) updates.fullName = input.fullName;
    if (input.dateOfBirth !== undefined) updates.dateOfBirth = input.dateOfBirth;
    if (input.countryCode !== undefined) {
      updates.countryCode = input.countryCode.toUpperCase();
    }
    if (input.role !== undefined) updates.role = input.role;
    if (input.status !== undefined) updates.status = input.status;
    if (input.emailVerified !== undefined) updates.emailVerified = input.emailVerified;
    if (input.newPassword) {
      updates.passwordHash = await bcrypt.hash(input.newPassword, 12);
    }

    if (Object.keys(updates).length === 0) {
      throw new ApiError(400, "NO_CHANGES", "No fields to update");
    }

    if (input.email) {
      const conflict = await tx
        .select()
        .from(users)
        .where(eq(users.email, input.email.toLowerCase()))
        .limit(1);
      if (conflict.length && conflict[0].id !== targetId) {
        throw new ApiError(409, "EMAIL_TAKEN", "That email is already in use");
      }
    }

    await tx.update(users).set(updates).where(eq(users.id, targetId));
    await tx.insert(auditLogs).values({
      actorId: adminId,
      action: "user.update",
      targetType: "user",
      targetId,
      metadata: { fields: Object.keys(updates), email: input.email },
    });

    return { ok: true };
  });
}

export async function deleteUserAsAdmin(adminId: string, targetId: string) {
  return db.transaction(async (tx) => {
    const [target] = await tx
      .select()
      .from(users)
      .where(eq(users.id, targetId))
      .limit(1);
    if (!target) {
      throw new ApiError(404, "NOT_FOUND", "User not found");
    }
    if (targetId === adminId) {
      throw new ApiError(400, "INVALID", "You cannot delete your own account here");
    }
    if (target.role === "super_admin") {
      throw new ApiError(
        403,
        "FORBIDDEN",
        "A Super Admin cannot be deleted through the API"
      );
    }

    const [actor] = await tx
      .select()
      .from(users)
      .where(eq(users.id, adminId))
      .limit(1);
    if (!actor) {
      throw new ApiError(403, "FORBIDDEN", "Administrator not found");
    }
    if (target.role === "admin" && actor.role !== "super_admin") {
      throw new ApiError(
        403,
        "FORBIDDEN",
        "Only a Super Admin can delete an administrator"
      );
    }

    const deletedAt = new Date();
    await tx
      .update(users)
      .set({
        status: "banned",
        deletedAt,
        email: `deleted+${targetId}@drunky.local`,
        fullName: "Deleted User",
        emailVerificationToken: null,
        passwordResetToken: null,
        passwordResetExpires: null,
      })
      .where(eq(users.id, targetId));

    await tx.insert(auditLogs).values({
      actorId: adminId,
      action: "user.delete",
      targetType: "user",
      targetId,
      metadata: { originalEmail: target.email },
    });

    return { ok: true };
  });
}
