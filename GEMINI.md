# Project Rules for Anando Pathshala (আনন্দ পাঠশালা)

## SIMPLIFIED RULES (টোকেন সাশ্রয়ী নির্দেশিকা)

1. **GitHub Push & Firebase Deploy (ACTIVE AUTOMATION):**
   কোড পরিবর্তন বা ফিচার আপডেট হলে সরাসরি GitHub-এ কমিট ও পুশ করতে হবে এবং Firebase Hosting (`anandapathshala.web.app`)-এ ডিপ্লয় করতে হবে:
   ```powershell
   git add -A
   git commit -m "feat/fix: <description>"
   git push origin main
   bun run build
   npx -y firebase-tools@latest deploy --only hosting
   ```

2. **DISABLED / বন্ধ থাকবে (টোকেন অপচয় রোধে):**
   - প্রতি টার্নে বারবার ইউনিট টেস্ট (`bun test`) রান করা বন্ধ থাকবে।
   - প্রতি টার্নে লোকালহোস্টের দীর্ঘ স্ট্যাটাস রিপোর্ট বা অপ্রয়োজনীয় কমান্ড চালানো বন্ধ থাকবে।
   - Netlify Deploy সম্পূর্ণ বন্ধ থাকবে (শুধুমাত্র ইউজার স্পষ্টভাবে চাইলে রান হবে)।

3. **রেসপন্স স্টাইল:**
   অপ্রয়োজনীয় দীর্ঘ রিপোর্ট না দিয়ে সংক্ষেপে সরাসরি কাজের ফলাফল ও GitHub পুশের তথ্য জানাতে হবে।
