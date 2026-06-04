"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import {
  Activity,
  Apple,
  BarChart3,
  ChevronRight,
  Droplets,
  Heart,
  Leaf,
  Scale,
  ShieldCheck,
  Target,
  Utensils,
} from "lucide-react";

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, duration: 0.6, ease: "easeOut" },
  }),
};

const features = [
  {
    icon: Scale,
    title: "Theo dõi Chỉ số",
    desc: "Tự động tính BMI, BMR, TDEE và phân bổ Macro phù hợp với cơ thể bạn.",
    color: "bg-fresh-100 text-fresh-600",
  },
  {
    icon: Utensils,
    title: "Gợi ý Thực đơn",
    desc: "Thực đơn mẫu 3 bữa mỗi ngày, phù hợp lượng Calo mục tiêu của bạn.",
    color: "bg-energy-100 text-energy-600",
  },
  {
    icon: BarChart3,
    title: "Biểu đồ Trực quan",
    desc: "Theo dõi tiến trình cân nặng, Macro và lượng nước uống mỗi ngày.",
    color: "bg-blue-100 text-blue-600",
  },
  {
    icon: Droplets,
    title: "Water Tracker",
    desc: "Nhắc nhở và ghi lại lượng nước uống mỗi ngày để giữ cơ thể khỏe mạnh.",
    color: "bg-cyan-100 text-cyan-600",
  },
  {
    icon: Target,
    title: "Mục tiêu Cá nhân",
    desc: "Giảm cân, giữ cân hay tăng cơ — hệ thống tùy chỉnh theo mục tiêu của bạn.",
    color: "bg-purple-100 text-purple-600",
  },
  {
    icon: ShieldCheck,
    title: "Quản trị An toàn",
    desc: "Admin quản lý người dùng, thực phẩm và thực đơn toàn diện.",
    color: "bg-rose-100 text-rose-600",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen gradient-hero">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white/70 backdrop-blur-lg border-b border-white/20">
        <div className="container mx-auto flex items-center justify-between h-16 px-4">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl gradient-primary flex items-center justify-center">
              <Leaf className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold text-foreground">
              Nutri<span className="text-fresh-500">Care</span>
            </span>
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/login">
              <Button variant="ghost" size="sm">
                Đăng nhập
              </Button>
            </Link>
            <Link href="/register">
              <Button size="sm" className="gap-1">
                Bắt đầu ngay <ChevronRight className="w-4 h-4" />
              </Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-4">
        <div className="container mx-auto text-center max-w-4xl">
          <motion.div
            initial="hidden"
            animate="visible"
            variants={fadeUp}
            custom={0}
            className="inline-flex items-center gap-2 bg-fresh-100 text-fresh-700 px-4 py-1.5 rounded-full text-sm font-medium mb-6"
          >
            <Heart className="w-4 h-4" />
            Chăm sóc sức khỏe thông minh
          </motion.div>

          <motion.h1
            initial="hidden"
            animate="visible"
            variants={fadeUp}
            custom={1}
            className="text-4xl md:text-6xl font-extrabold text-foreground leading-tight mb-6"
          >
            Theo dõi Dinh dưỡng
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-fresh-500 to-fresh-600">
              Xây dựng Cơ thể Khỏe mạnh
            </span>
          </motion.h1>

          <motion.p
            initial="hidden"
            animate="visible"
            variants={fadeUp}
            custom={2}
            className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-10"
          >
            NutriCare giúp bạn tính toán chỉ số cơ thể, theo dõi lượng Calo hàng ngày, gợi ý
            thực đơn phù hợp và đạt được mục tiêu sức khỏe mong muốn.
          </motion.p>

          <motion.div
            initial="hidden"
            animate="visible"
            variants={fadeUp}
            custom={3}
            className="flex flex-col sm:flex-row gap-4 justify-center"
          >
            <Link href="/register">
              <Button size="lg" className="text-base gap-2 px-8">
                <Apple className="w-5 h-5" />
                Đăng ký Miễn phí
              </Button>
            </Link>
            <Link href="/login">
              <Button size="lg" variant="outline" className="text-base gap-2 px-8">
                <Activity className="w-5 h-5" />
                Đăng nhập
              </Button>
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-4">
        <div className="container mx-auto max-w-6xl">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={fadeUp}
            custom={0}
            className="text-center mb-14"
          >
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
              Tính năng <span className="text-fresh-500">Nổi bật</span>
            </h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              Tất cả những gì bạn cần để quản lý dinh dưỡng và theo dõi sức khỏe mỗi ngày.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, i) => (
              <motion.div
                key={feature.title}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                variants={fadeUp}
                custom={i + 1}
                className="glass-card-hover rounded-2xl p-6"
              >
                <div
                  className={`w-12 h-12 rounded-xl ${feature.color} flex items-center justify-center mb-4`}
                >
                  <feature.icon className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2">{feature.title}</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">{feature.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4">
        <div className="container mx-auto max-w-4xl">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={fadeUp}
            custom={0}
            className="gradient-primary rounded-3xl p-10 md:p-16 text-center text-white relative overflow-hidden"
          >
            <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4wNSI+PHBhdGggZD0iTTM2IDM0djItSDI0di0yaDEyem0wLTMwVjBoLTEydjRoMTJ6TTI0IDI0djJIMTJ2LTJoMTJ6Ii8+PC9nPjwvZz48L3N2Zz4=')] opacity-50"></div>
            <div className="relative z-10">
              <h2 className="text-3xl md:text-4xl font-bold mb-4">
                Sẵn sàng bắt đầu hành trình?
              </h2>
              <p className="text-white/80 text-lg mb-8 max-w-xl mx-auto">
                Tham gia cùng hàng nghìn người dùng đang cải thiện sức khỏe mỗi ngày với
                NutriCare.
              </p>
              <Link href="/register">
                <Button size="lg" variant="accent" className="text-base px-10 gap-2">
                  Bắt đầu ngay hôm nay
                  <ChevronRight className="w-5 h-5" />
                </Button>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t bg-white/50 backdrop-blur-sm py-8 px-4">
        <div className="container mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg gradient-primary flex items-center justify-center">
              <Leaf className="w-4 h-4 text-white" />
            </div>
            <span className="font-semibold">
              Nutri<span className="text-fresh-500">Care</span>
            </span>
          </div>
          <p className="text-sm text-muted-foreground">
            &copy; {new Date().getFullYear()} NutriCare. Xây dựng vì sức khỏe cộng đồng.
          </p>
        </div>
      </footer>
    </div>
  );
}
