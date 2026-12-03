# VA Desk: Client, Order & Payment Tracker

Real estate virtual assistant business ke liye ek private system: clients, orders, payments, follow-ups aur spreadsheet import/export.

**Tech:** Next.js 15 (React) + Tailwind CSS + Supabase (database aur login). Vercel pe free deploy ho jata hai.

---

## Kya kya hai

| Page | Kaam |
|---|---|
| **Dashboard** | Is mahine kitni payment mili, kitna lena baqi hai, kitni payments verify karni hain, open orders, 6 mahine ka chart, aur "To do" list (overdue orders, follow-ups, payment collect karni hai) |
| **Orders** | Saare orders, status tabs (Pending, In progress, Completed, Cancelled), payment filter, search. Har order ka apna page |
| **Order page** | Order status (kaam kahan tak pohncha) aur payment (kitna mila) **alag alag**. Payments add karein aur "Confirm received" dabayein |
| **Clients** | Har client ka card: total business, kitna owe karta hai, last order, follow-up date. Client page pe poori history |
| **Payments** | Har payment ek jagah. "To verify" tab mein woh payments jo client ne bheji lekin aap ne abhi check nahi ki |
| **Import / Export** | Purani Google Sheet / Excel ki CSV upload karein. Backup CSV download karein |

### Order status vs payment status
- **Order status** = kaam: Pending → In progress → Completed (ya Cancelled)
- **Payment** = paisa. Har order mein kai payments ho sakti hain (advance, baqi amount):
  - *Received in my account* = paisa aa gaya
  - *Client sent it, I have to check* = client keh raha hai bhej di, aap ne confirm karni hai (purple "Sent, verify")
  - Order pe khud calculate hota hai: **Paid**, **Partially paid**, **Sent, verify**, ya **Unpaid**, aur **Balance due**

---

## Setup (pehli dafa, takreeban 20 minute)

### Step 1: Supabase (database) banayein
1. https://supabase.com pe free account banayein.
2. **New project** dabayein. Naam dein (jaise `va-desk`), ek strong database password rakhein, region apne clients ke qareeb (jaise US East) chunein.
3. Project banne ke baad left menu mein **SQL Editor** kholein → **New query**.
4. Is project ki file `supabase/schema.sql` kholein, poora text copy karein, wahan paste karein aur **Run** dabayein. "Success" aana chahiye.
5. Left menu mein **Project Settings → API** (ya **Connect**) kholein. Do cheezein copy karein:
   - **Project URL** (jaise `https://abcd1234.supabase.co`)
   - **anon / publishable key**

### Step 2: Login settings
1. Supabase mein **Authentication → Sign In / Providers → Email** kholein.
2. Agar email confirm ka jhanjhat nahi chahiye to **Confirm email** off kar dein.
3. App mein apna account banane ke baad (neeche Step 4), wapas aa kar **Allow new users to sign up** **off** kar dein. Is se koi aur account nahi bana sakega. (Waise bhi har user sirf apna data dekhta hai.)

### Step 3: Apne computer pe chalayein (optional)
Node.js 20 ya naya install hona chahiye (https://nodejs.org).
```bash
npm install
cp .env.example .env.local      # Windows: copy .env.example .env.local
```
`.env.local` kholein aur Step 1 ki URL aur key daalein. Phir:
```bash
npm run dev
```
Browser mein http://localhost:3000 kholein.

### Step 4: Vercel pe live karein
1. Code ko GitHub pe daalein: https://github.com/new pe **private** repo banayein, phir is folder mein:
   ```bash
   git init
   git add .
   git commit -m "VA Desk"
   git branch -M main
   git remote add origin https://github.com/APKA-USERNAME/va-desk.git
   git push -u origin main
   ```
2. https://vercel.com pe GitHub se login karein → **Add New → Project** → apna repo **Import** karein.
3. **Environment Variables** mein yeh do daalein:
   - `NEXT_PUBLIC_SUPABASE_URL` = aapki Project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = aapki anon key
4. **Deploy** dabayein. 1 2 minute mein link mil jayega, jaise `va-desk.vercel.app`.
5. Link kholein → **First time? Create account** → apni email aur password se account banayein → Step 2.3 (sign up off).
6. Supabase mein **Authentication → URL Configuration** mein **Site URL** apni Vercel link set kar dein.

Ab phone pe bhi yeh link kholein aur browser menu se **Add to Home screen** kar dein, app ki tarah chalega.

### Baad mein change karna
Code mein kuch bhi badlein, `git push` karein, Vercel khud naya version live kar dega.

---

## Aam changes kahan karein

| Kya badalna hai | File |
|---|---|
| Services ki list aur unke rang | `lib/constants.ts` → `SERVICES`, `SERVICE_COLORS` |
| Payment methods (PayPal, Wise…) | `lib/constants.ts` → `PAYMENT_METHODS` |
| Brand rang (green) | `tailwind.config.ts` → `brand` |
| App ka naam "VA Desk" | `components/Shell.tsx`, `app/login/page.tsx`, `app/layout.tsx` |
| Database tables | `supabase/schema.sql` |

## Folder structure
```
app/
  login/page.tsx              login / sign up
  (app)/layout.tsx            login check + sidebar
  (app)/page.tsx              dashboard
  (app)/orders/…              orders list, order page
  (app)/clients/…             clients list, client page
  (app)/payments/page.tsx     all payments
  (app)/import-export/…       CSV import & export
components/                   forms, sidebar, buttons, badges
lib/                          supabase connection, types, calculations, CSV
supabase/schema.sql           database tables + security
```

## Data ki hifazat
- Har table pe Row Level Security on hai: login user sirf apni rows dekh aur badal sakta hai.
- Supabase free plan mein project 1 hafta bilkul use na ho to pause ho jata hai. Dashboard se dobara "Restore" kar sakte hain, data safe rehta hai. Mahine mein ek dafa **Import / Export → Orders CSV** se backup le lein.
