import { action } from "./_generated/server";
import { v } from "convex/values";

export const initiatePayment = action({
  args: {
    blogId: v.id("blogs"),
    userId: v.string(),
    amount: v.number(),
    phoneNumber: v.string(),
  },
  handler: async (_ctx, args) => {
    // Hardcoding the credentials you provided to bypass any env var issues
    const issuer = "https://id.iotec.io";
    const clientId = "pay-01a1fd43-7c6f-72ca-8bbf-6ce26e30fc39";
    const clientSecret = "Tnh6p4BEiomMMYzfDvTPl8zqJUcp5dJPUojWe1USSS1rQ1RwmIh6jKOvs6u8rgM4z6csINyA68kMpujETo3MpH";
    
    // Using the Staging URL from your earlier message for the API Base
    const payBaseUrl = "https://pay-staging.iotec.io/api"; 
    const walletId = "01a1fd43-7f7b-756a-bd16-7216b3d87df6";
    
    // Changed to UGX to match your UI screenshot ("UGX 5,000")
    const currency = "UGX"; 

    // API requires a minimum amount of 500
    const finalAmount = Math.max(args.amount, 500);

    try {
      // 1. Get the Auth Token
      const tokenResponse = await fetch(`${issuer}/connect/token`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "client_credentials",
          client_id: clientId,
          client_secret: clientSecret,
        }),
      });

      if (!tokenResponse.ok) {
        // This will print the exact error from IOTEC to your Convex terminal
        const errorText = await tokenResponse.text();
        console.error("IOTEC TOKEN ERROR DETAILS:", errorText);
        throw new Error(`Failed to get IOTEC Auth Token: ${errorText}`);
      }
      
      const tokenData = await tokenResponse.json();

      // 2. Initiate Collection
      const paymentResponse = await fetch(`${payBaseUrl}/collections/collect`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${tokenData.access_token}`,
        },
        body: JSON.stringify({
          category: "MobileMoney",
          currency: currency,
          walletId: walletId,
          externalId: `blog_${args.blogId}_${Date.now()}`,
          payer: args.phoneNumber, 
          amount: finalAmount,
          payerNote: "Payment for premium blog",
          payeeNote: "Blog Access",
          transactionChargesCategory: "ChargeWallet", 
        }),
      });

      if (!paymentResponse.ok) {
         const errorData = await paymentResponse.text();
         console.error("IOTEC COLLECTION ERROR DETAILS:", errorData);
         throw new Error(`IOTEC Collection Failed: ${errorData}`);
      }

      return await paymentResponse.json();

    } catch (error: any) {
      console.error("Payment error:", error);
      throw new Error(error.message);
    }
  },
});