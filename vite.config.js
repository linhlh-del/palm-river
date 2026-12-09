import { defineConfig, loadEnv } from "vite";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import babel from "@rolldown/plugin-babel";
import { dirname } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));

export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, root, ""), ...process.env };
  const supabaseUrl = (env.CMS_SUPABASE_URL || env.VITE_SUPABASE_URL || "").replace(/\/+$/, "");
  const apiBase = (env.VITE_API_BASE_URL || "").replace(/\/+$/, "");
  // Biến server-only (KHÔNG có tiền tố VITE_) để chỉ Vite dev proxy ở Node đọc, không bundle ra trình duyệt
  const reverIntakeUrl =
    env.REVER_INTAKE_URL ||
    "https://my.rever.vn/api/lead-distribution/public/lead/intake";
  const reverIntakeKey = (env.REVER_INTAKE_KEY || "").trim();
  let reverOrigin = "https://my.rever.vn";
  let reverPath = "/api/lead-distribution/public/lead/intake";
  try {
    const parsed = new URL(reverIntakeUrl);
    reverOrigin = parsed.origin;
    reverPath = parsed.pathname + parsed.search;
  } catch {
    // fallback mặc định
  }

  const proxy = {
    "/__rever_intake": {
      target: reverOrigin,
      changeOrigin: true,
      rewrite: () => reverPath,
      headers: {
        Origin: env.CMS_SITE_URL || "https://canho-palmriver.vn",
        ...(reverIntakeKey ? { "X-Intake-Key": reverIntakeKey } : {}),
      },
    },
  };
  if (apiBase) {
    proxy["/api"] = {
      target: apiBase,
      changeOrigin: true,
    };
  }

  return {
    base: "/",
    build: {
      // Hỗ trợ đầy đủ iPhone 7/7 Plus (iOS 15.8 / Safari 15.6) và các dòng iPhone cũ hơn (iOS 13.1+):
      // tránh Vite 8 / LightningCSS nén @media (max-width) thành @media (width<=...) (chỉ có từ Safari 16.4+)
      target: ["es2020", "chrome87", "edge88", "firefox78", "safari13.1"],
      cssTarget: ["chrome87", "edge88", "firefox78", "safari13.1"],
    },
    ssr: {
      // @panzoom/panzoom là CJS, cần bundle vào SSR để prerender trang chi tiết /tien-ich không lỗi ESM default export
      noExternal: ["@panzoom/panzoom"],
    },
    define: {
      "import.meta.env.VITE_CMS_PROJECT": JSON.stringify("palm-river-mkt"),
      "import.meta.env.VITE_CMS_COLLECT_URL": JSON.stringify(
        env.VITE_CMS_COLLECT_URL || (supabaseUrl ? `${supabaseUrl}/functions/v1/collect` : ""),
      ),
    },
    server: { proxy },
    plugins: [react(), babel({ presets: [reactCompilerPreset()] })],
  };
});
