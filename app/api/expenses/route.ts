import { NextRequest, NextResponse } from "next/server";
import {
  isAuthenticationRequiredError,
  requireCurrentUser,
} from "@/lib/server/auth";
import {
  getDatabaseSchemaMissingMessage,
  getEmptyExpensesResult,
  getExpensesForUser,
  isDatabaseSchemaMissingError,
} from "@/lib/server/expenses";

export async function GET(request: NextRequest) {
  try {
    const currentUser = await requireCurrentUser();
    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get("start");
    const endDate = searchParams.get("end");

    if (!startDate || !endDate) {
      return NextResponse.json({ error: "Missing date range" }, { status: 400 });
    }

    const result = await getExpensesForUser({
      userId: currentUser.id,
      startDate,
      endDate,
      store: searchParams.get("store") ?? undefined,
      currency: searchParams.get("currency"),
      defaultCurrency: currentUser.defaultCurrency,
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("Get expenses error:", error);

    if (isAuthenticationRequiredError(error)) {
      return NextResponse.json({ error: error.message }, { status: 401 });
    }

    if (error instanceof Error && error.message.includes("DATABASE_URL")) {
      return NextResponse.json(getEmptyExpensesResult());
    }

    if (isDatabaseSchemaMissingError(error)) {
      return NextResponse.json(
        { error: getDatabaseSchemaMissingMessage() },
        { status: 503 }
      );
    }

    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to get expenses" },
      { status: 500 }
    );
  }
}
