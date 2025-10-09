import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from "next/server";

// Function to convert File to base64
async function fileToBase64(file) {
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    return buffer.toString("base64");
}

export async function POST(request) {
    try {
        const formData = await request.formData();
        const file = formData.get('file');

        if (!file) {
            return NextResponse.json({ error: "No file provided" }, { status: 400 });
        }

        // Check if API key is available
        if (!process.env.GEMINI_API_KEY) {
            return NextResponse.json({ error: "Gemini API key is not configured" }, { status: 500 });
        }

        // Temporarily disable AI processing due to API model issues
        // TODO: Fix Gemini API model compatibility
        return NextResponse.json({ error: "AI processing temporarily disabled due to API model compatibility issues" }, { status: 503 });

        // Initialize Gemini API
        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash-latest" });

        // Convert image file to base64
        const base64Image = await fileToBase64(file);

        // Create image part for the model
        const imagePart = {
            inlineData: {
                data: base64Image,
                mimeType: file.type,
            },
        };

        // Define the prompt for car detail extraction
        const prompt = `
      Analyze this car image and extract the following information:
      1. Make (manufacturer)
      2. Model
      3. Year (approximately)
      4. Color
      5. Body type (SUV, Sedan, Hatchback, etc.)
      6. Mileage
      7. Fuel type (your best guess)
      8. Transmission type (your best guess)
      9. Price (your best guess in USD, just the number)
      10. Short Description as to be added to a car listing

      Format your response as a clean JSON object with these fields:
      {
        "make": "",
        "model": "",
        "year": 0000,
        "color": "",
        "price": "25000",
        "mileage": "15000",
        "bodyType": "",
        "fuelType": "",
        "transmission": "",
        "description": "",
        "confidence": 0.0
      }

      For price, provide a realistic estimate in USD (just the number, no currency symbols).
      For confidence, provide a value between 0 and 1 representing how confident you are in your overall identification.
      Only respond with the JSON object, nothing else.
    `;

        // Get response from Gemini
        const result = await model.generateContent([imagePart, prompt]);
        const response = await result.response;
        const text = response.text();
        const cleanedText = text.replace(/```(?:json)?\n?/g, "").trim();

        // Parse the JSON response
        try {
            const carDetails = JSON.parse(cleanedText);

            return NextResponse.json({
                success: true,
                rawResponse: text,
                cleanedResponse: cleanedText,
                parsedData: carDetails,
                priceType: typeof carDetails.price,
                priceValue: carDetails.price,
                priceParsed: parseFloat(carDetails.price)
            });
        } catch (parseError) {
            return NextResponse.json({
                success: false,
                error: parseError.message,
                rawResponse: text,
                cleanedResponse: cleanedText
            }, { status: 500 });
        }

    } catch (error) {
        return NextResponse.json({
            error: error.message
        }, { status: 500 });
    }
}




