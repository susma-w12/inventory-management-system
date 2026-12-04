import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { acceptSponsoredDistributorInvitation } from "@/lib/auth/distributor-onboarding";
import { consumeRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { isValidNepalPhone } from "@/lib/validations/auth";

const acceptInviteSchema = z.object({
  token: z.string().trim().min(1, "Invitation token is required."),
  firstName: z
    .string()
    .trim()
    .min(1, "First name is required.")
    .max(80, "First name cannot exceed 80 characters."),
  lastName: z
    .string()
    .trim()
    .min(1, "Last name is required.")
    .max(80, "Last name cannot exceed 80 characters."),
  phone: z
    .string()
    .trim()
    .refine(
      isValidNepalPhone,
      "Enter a valid Nepal phone number (e.g. +977-98XXXXXXXX)."
    ),
  password: z.string().min(8, "Password must be at least 8 characters long."),
});

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    const rate = await consumeRateLimit({
      key: `accept-dist-invite:${ip}`,
      maxRequests: 10,
      windowMs: 15 * 60 * 1000,
    });

    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Too many activation attempts. Please try again in ${rate.retryAfterSeconds} seconds.`,
        },
        { status: 429 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = acceptInviteSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Invalid activation details.",
        },
        { status: 400 }
      );
    }

    const result = await acceptSponsoredDistributorInvitation({
      rawToken: parsed.data.token,
      firstName: parsed.data.firstName,
      lastName: parsed.data.lastName,
      phone: parsed.data.phone,
      password: parsed.data.password,
      req: request,
    });

    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }

    return NextResponse.json(
      {
        success: true,
        redirectTo: "/login?invited=1",
        data: result.data,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[AcceptDistributorInviteAPI] Unexpected error:", error);
    return NextResponse.json(
      { error: "Unable to process invitation acceptance right now." },
      { status: 500 }
    );
  }
}
