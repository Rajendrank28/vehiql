import { db } from "@/lib/prisma";
import { createClient } from "@/lib/supabase";
import { auth } from "@clerk/nextjs/server";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function GET() {
    try {
        const results = {
            database: "❌ Failed",
            supabase: "❌ Failed",
            clerk: "❌ Failed",
            storage: "❌ Failed"
        };

        // Test database connection
        try {
            await db.$queryRaw`SELECT 1`;
            results.database = "✅ Connected";
        } catch (error) {
            results.database = `❌ Error: ${error.message}`;
        }

        // Test Supabase connection
        try {
            const cookieStore = await cookies();
            const supabase = createClient(cookieStore);
            const { data, error } = await supabase.storage.listBuckets();
            if (error) {
                results.supabase = `❌ Error: ${error.message}`;
            } else {
                results.supabase = "✅ Connected";

                // Check if car-images bucket exists
                const carImagesBucket = data.find(bucket => bucket.name === 'car-images');
                if (carImagesBucket) {
                    results.storage = "✅ car-images bucket exists";
                } else {
                    results.storage = "❌ car-images bucket missing";
                }
            }
        } catch (error) {
            results.supabase = `❌ Error: ${error.message}`;
        }

        // Test Clerk authentication
        try {
            const { userId } = await auth();
            if (userId) {
                results.clerk = "✅ Authenticated";
            } else {
                results.clerk = "❌ Not authenticated";
            }
        } catch (error) {
            results.clerk = `❌ Error: ${error.message}`;
        }

        return NextResponse.json({
            message: "System Status Check",
            results,
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        return NextResponse.json({
            error: error.message
        }, { status: 500 });
    }
} 