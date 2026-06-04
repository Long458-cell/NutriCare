# NutriCare — Hệ thống hỗ trợ dinh dưỡng và theo dõi chỉ số cơ thể.

**Mục đích**: Hướng dẫn chi tiết cách thiết lập, chạy và hiểu cấu trúc dự án NutriCare (Next.js + Supabase).

## 🚀 Tính năng chính
- **Đăng ký / Đăng nhập**: Quản lý người dùng, xác thực qua Supabase.
- **Onboarding**: Luồng người dùng mới để nhập thông tin cơ thể (cân nặng, chiều cao, tuổi, giới tính, mục tiêu) và tính toán chỉ số dinh dưỡng.
- **Dashboard cá nhân**: Hiển thị tiến độ cân nặng, chỉ số BMI, lượng nước, calo, macro và nhật ký bữa ăn.
- **Ghi chép bữa ăn**: Giao diện nhập thông tin và lưu lịch sử bữa ăn.
- **Cập nhật chỉ số cơ thể**: Cho phép cập nhật cân nặng, tính toán lại BMI và lưu log thay đổi.
- **Gợi ý dinh dưỡng**: Tính toán calo mục tiêu, macro và đề xuất dinh dưỡng dựa trên mục tiêu giảm/tăng cân.
- **Quản trị**: Trang `admin` để quản lý người dùng, quản lý thực phẩm và các dữ liệu dinh dưỡng.

## 🧱 Yêu cầu hệ thống
- **Phần mềm**: Node.js >= 18 (khuyến nghị), npm hoặc pnpm.
- **Framework / thư viện chính**: Next.js 14+ (App Router), React 18+, TypeScript.
- **UI / CSS**: Tailwind CSS, PostCSS, `tailwindcss-animate`, `tailwind-merge`.
- **Supabase**: `@supabase/supabase-js`, `@supabase/ssr`.
- **Dịch vụ**: Project Supabase (Postgres, Auth, Storage). Bạn cần tạo project Supabase để chạy local.

## ⚙️ Cài đặt và chạy
1. Sao chép repository về máy:

```bash
git clone <your-repo-url>
cd nutricare
```

2. Cài đặt phụ thuộc:

```bash
npm install @supabase/supabase-js @supabase/ssr
npm install
```

Hoặc nếu bạn dùng pnpm:

```bash
pnpm install
```

3. Tạo file môi trường `.env.local` ở thư mục gốc dự án và thêm các biến sau (thay bằng giá trị từ project Supabase của bạn):

```env
NEXT_PUBLIC_SUPABASE_URL=https://ihkqzftxlyocmroessus.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_*****************
SUPABASE_SERVICE_ROLE_KEY=sb_secret_******************
```

- **Lưu ý bảo mật**: `SUPABASE_SERVICE_ROLE_KEY` là key bí mật — **Tuyệt đối không** commit giá trị này lên GitHub công khai. Chỉ lưu trong môi trường an toàn hoặc secrets trên hosting.

4. Chuẩn bị Supabase:
- Tạo một project mới trên https://app.supabase.com.
- Mở phần `SQL Editor` và chạy file schema để tạo bảng: xem [supabase/schema.sql](supabase/schema.sql).
- Trong `Settings > API` lấy `URL` và `anon/public key` (PUBLIC).
- Tạo `Service Role` key từ `Settings > API` hoặc `Project Settings` nếu cần cho các thao tác server.
- Thiết lập Row Level Security (RLS) và policy theo schema: project này có helper `is_admin()` và một số policy mẫu (xem `supabase/schema.sql`).

5. Thiết lập database trên Supabase:
- Mở `supabase/schema.sql` và chạy toàn bộ SQL trong SQL Editor của Supabase để tạo bảng, function, policy.
- Nếu muốn seed dữ liệu mẫu, chạy script:

```bash
node scripts/seed-users.mjs
```

6. Chạy ứng dụng Next.js:

```bash
npm run dev
```

7. Mở trình duyệt vào `http://localhost:3000`.

## 🔐 Bảo mật & Triển khai
- Khi deploy (Vercel/Netlify/Render), thêm biến môi trường tương tự vào phần cấu hình môi trường của dịch vụ deploy, và tuyệt đối ẩn `SUPABASE_SERVICE_ROLE_KEY`.

## 🏗️ Kiến trúc hệ thống
**Sơ đồ kiến trúc MVC cải tiến được ánh xạ theo kiến trúc Next.js App Router và Supabase**

```mermaid
flowchart LR


    subgraph V[View - Tầng giao diện]
        V1[Next.js Pages / Components]
        V2[Dashboard / Forms / Admin UI]
        V1 --> V2
    end

    subgraph C[Controller - Tầng điều phối]
        C1[Server Actions]
        C2[Route Handlers]
        C3[Middleware]
    end

    subgraph M[Model - Tầng dữ liệu]
        M1[Supabase Client SDK]
        M2[Supabase Auth]
        M3[PostgreSQL Database]
        M4[RLS Policies]
        M5[Database Functions / Triggers]
    end

    V2 -->|Gửi yêu cầu| C1
    V2 -->|Điều hướng / xác thực| C3
    C1 --> C2
    C2 --> M1
    C3 --> M2
    M1 --> M3
    M3 --> M4
    M3 --> M5
    M3 -->|Trả dữ liệu| C1
    C1 -->|Cập nhật giao diện| V1
```

## 🔄 Quy trình nghiệp vụ
**Sơ đồ quy trình nghiệp vụ tổng quát**

```mermaid
flowchart TD

    Start([Start])
    End([Stop])

    A[Truy cập website]

    B{Đã có session đăng nhập?}

    C{Chọn Đăng ký?}
    D[Đăng ký thành công]
    E[Nhập chỉ số đầu vào]
    F[Tính BMI, BMR, TDEE<br/>Target Calories, Macro]
    G[Upsert user_metrics<br/>Tạo body_log đầu tiên]
    H[Mở /dashboard]

    I[Đăng nhập thành công]

    J{Đã hoàn thành onboarding?}

    K[Dashboard sẵn sàng]

    L[Người dùng chọn chức năng]

    M{Log Meal?}
    N[Tìm food + nhập servings]
    O[Insert food_logs]

    P{Water Tracker?}
    Q[Cập nhật water_logs<br/>theo ngày]

    R{Body Update?}
    S[Nhập cân nặng mới]
    T[Insert body_logs + update user_metrics]

    U[Xem tổng hợp dinh dưỡng]

    V{Yêu cầu vào /admin?}

    W{Role = admin?}

    X[Admin Dashboard]

    Y{Foods?}
    Z[Quản lý Foods<br/>Thêm / Sửa / Xóa]

    AA[Quản lý Users]

    AB{Tiếp tục admin?}

    AC[Trở về Dashboard]

    AD{Đăng xuất?}

    Start --> A
    A --> B

    B -- Có --> H

    B -- Chưa --> C

    C -- Đăng ký --> D
    D --> E
    E --> F
    F --> G
    G --> H

    C -- Đăng nhập --> I
    I --> H

    H --> J

    J -- Đã --> K

    J -- Chưa --> E
    G --> K

    K --> L

    L --> M

    M -- Có --> N
    N --> O
    O --> V

    M -- Không --> P

    P -- Có --> Q
    Q --> V

    P -- Không --> R

    R -- Có --> S
    S --> T
    T --> V

    R -- Không --> U
    U --> V

    V -- Không --> AD

    V -- Có --> W

    W -- Không --> AC

    W -- Có --> X

    X --> Y

    Y -- Có --> Z
    Z --> AB

    Y -- Users --> AA
    AA --> AB

    AB -- Có --> Y
    AB -- Không --> AC

    AC --> AD

    AD -- Không --> L
    AD -- Có --> End
```

## 📂 Cấu trúc dự án

```
nutricare/
├── README.md                         # Tài liệu hướng dẫn dự án
├── package.json                      # Khai báo phụ thuộc và script npm
├── tsconfig.json                     # Cấu hình TypeScript
├── next.config.mjs                   # Cấu hình Next.js
├── postcss.config.js                 # Cấu hình PostCSS / Tailwind
├── next-env.d.ts                     # Kiểu khai báo môi trường Next.js
├── .env.local                        # Biến môi trường local (không commit)
│
├── src/
│   ├── app/                          # App Router của Next.js
│   │   ├── layout.tsx                # Layout chung của ứng dụng
│   │   ├── page.tsx                  # Trang chủ / landing page
│   │   ├── auth/                     # Đăng nhập / đăng ký
│   │   │   ├── login/page.tsx
│   │   │   └── register/page.tsx
│   │   ├── admin/                    # Trang quản trị
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx
│   │   │   ├── foods/page.tsx
│   │   │   └── users/page.tsx
│   │   ├── dashboard/                # Bảng điều khiển người dùng
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx
│   │   │   ├── body-update/page.tsx
│   │   │   ├── log-meal/page.tsx
│   │   │   └── nutrition/page.tsx
│   │   └── onboarding/page.tsx       # Dành cho người dùng mới
│   │
│   ├── components/                   # Component UI tái sử dụng
│   │   ├── dashboard/                # Component dashboard
│   │   │   ├── calorie-progress.tsx
│   │   │   ├── macro-chart.tsx
│   │   │   ├── metric-card.tsx
│   │   │   ├── water-tracker.tsx
│   │   │   └── weight-chart.tsx
│   │   ├── layout/                   # Layout helper
│   │   │   └── dashboard-shell.tsx
│   │   ├── providers/                # Provider / context
│   │   │   └── auth-provider.tsx
│   │   └── ui/                       # Component UI cơ bản
│   │       ├── avatar.tsx
│   │       ├── button.tsx
│   │       ├── card.tsx
│   │       ├── dialog.tsx
│   │       ├── input.tsx
│   │       ├── label.tsx
│   │       ├── progress.tsx
│   │       ├── select.tsx
│   │       └── separator.tsx
│   │
│   ├── lib/                          # Helper và Supabase client
│   │   ├── calculations.ts
│   │   ├── utils.ts
│   │   └── supabase/
│   │       ├── client.ts
│   │       ├── server.ts
│   │       ├── middleware.ts
│   │       └── queries.ts
│   │
│   ├── stores/                       # State management
│   │   ├── app-store.ts
│   │   └── auth-store.ts
│   │
│   └── types/                        # Kiểu dữ liệu TypeScript
│       ├── database.ts
│       └── index.ts
│
├── supabase/                         # Tập lệnh Supabase / schema database
│   └── schema.sql
│
└── scripts/
    └── seed-users.mjs                # Script seed dữ liệu mẫu
```

Một vài file đáng chú ý:
- `src/lib/supabase/client.ts` — Khởi tạo Supabase client cho client-side.
- `src/lib/supabase/server.ts` — Khởi tạo Supabase client cho server-side.
- `supabase/schema.sql` — Schema và policy Supabase.

**Các lệnh tiện ích**
- Cài đặt: `npm install`
- Chạy dev: `npm run dev`
- Kiểm tra/seed DB (nếu có): `node scripts/seed-users.mjs`

## 📜 Giấy phép

MIT License

Copyright (c) 2026 Lã Bảo Long

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.