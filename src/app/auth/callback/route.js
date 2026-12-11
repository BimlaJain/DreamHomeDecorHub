
import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";

export async function GET(request) {
    const url = new URL(request.url);

    const code = url.searchParams.get("code");
    const next = url.searchParams.get("next") || "/admin/login";

    const safeNext =
        next.startsWith("/") && !next.startsWith("//")
            ? next
            : "/admin/login";

    if (!code) {
        console.error(
            "AUTH CALLBACK: CODE IS MISSING",
            url.pathname,
            url.search
        );

        return NextResponse.redirect(
            new URL(
                "/admin/login?error=missing_auth_code",
                url.origin
            )
        );
    }

    const response = NextResponse.redirect(
        new URL(safeNext, url.origin)
    );

    const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL,
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
        {
            cookies: {
                getAll() {
                    return request.cookies.getAll();
                },
                setAll(cookiesToSet) {
                    cookiesToSet.forEach(
                        ({ name, value, options }) => {
                            response.cookies.set(
                                name,
                                value,
                                options
                            );
                        }
                    );
                },
            },
        }
    );

    const { error } =
        await supabase.auth.exchangeCodeForSession(code);

    if (error) {
        console.error(
            "SUPABASE CALLBACK ERROR:",
            error.message,
            error.status
        );

        return NextResponse.redirect(
            new URL(
                "/admin/login?error=auth_callback_failed",
                url.origin
            )
        );
    }

    return response;
}
