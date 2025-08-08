import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase";
import { cookies } from "next/headers";
import { db } from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";

export async function POST(request) {
  try {
    const results = {
      auth: "❌ Failed",
      user: "❌ Failed",
      supabase: "❌ Failed",
      storage: "❌ Failed",
      database: "❌ Failed"
    };

    // Test authentication
    try {
      const { userId } = await auth();
      if (userId) {
        results.auth = "✅ Authenticated";
        
        // Test user in database
        try {
          const user = await db.user.findUnique({
            where: { clerkUserId: userId },
          });
          if (user) {
            results.user = "✅ User found in database";
          } else {
            results.user = "❌ User not found in database";
          }
        } catch (error) {
          results.user = `❌ Database error: ${error.message}`;
        }
      } else {
        results.auth = "❌ Not authenticated";
      }
    } catch (error) {
      results.auth = `❌ Auth error: ${error.message}`;
    }

    // Test Supabase storage
    try {
      const cookieStore = await cookies();
      const supabase = createClient(cookieStore);
      
      // Test bucket access
      const { data: buckets, error: bucketError } = await supabase.storage.listBuckets();
      if (bucketError) {
        results.supabase = `❌ Bucket list error: ${bucketError.message}`;
      } else {
        results.supabase = "✅ Supabase connected";
        
        // Check for car-images bucket
        const carImagesBucket = buckets.find(bucket => bucket.name === 'car-images');
        if (carImagesBucket) {
          results.storage = "✅ car-images bucket found";
          
          // Test file upload (small test file)
          const testContent = "test";
          const testBuffer = Buffer.from(testContent);
          
          const { data: uploadData, error: uploadError } = await supabase.storage
            .from('car-images')
            .upload(`test-${Date.now()}.txt`, testBuffer, {
              contentType: 'text/plain',
            });
            
          if (uploadError) {
            results.storage = `❌ Upload test failed: ${uploadError.message}`;
          } else {
            results.storage = "✅ Upload test successful";
            
            // Clean up test file
            await supabase.storage
              .from('car-images')
              .remove([uploadData.path]);
          }
        } else {
          results.storage = "❌ car-images bucket not found";
        }
      }
    } catch (error) {
      results.supabase = `❌ Supabase error: ${error.message}`;
    }

    // Test database connection
    try {
      await db.$queryRaw`SELECT 1`;
      results.database = "✅ Database connected";
    } catch (error) {
      results.database = `❌ Database error: ${error.message}`;
    }

    return NextResponse.json({
      message: "Car Addition Debug Test",
      results,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    return NextResponse.json({
      error: error.message
    }, { status: 500 });
  }
}

