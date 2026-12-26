# Razorpay chalu karna — Mugtee
Code taiyaar hai: app/api/billing/razorpay (order + signature verify).
Keys ke bina API saaf 501 deta hai: "Payment abhi chalu nahi hai."

## Test mode (paisa nahi lagega)
1. dashboard.razorpay.com par account banao / login karo
2. Settings → API Keys → Test Mode ON → Generate Test Key
3. Vercel dono projects (mugtee-ai-studio-6k87, mugtee-ai-studio) env mein lagao:
   RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, NEXT_PUBLIC_RAZORPAY_KEY_ID
4. Redeploy, /plans se ₹499 wala plan chuno, test UPI/card se payment karo
   (Razorpay test card: 4111 1111 1111 1111, koi bhi future date/CVV)
5. Payment success + signature verify hote hi plan active hona chahiye

## Live mode
KYC complete karke Live keys banao, wahi env badal do. Keys kabhi chat/Git mein mat daalo.
