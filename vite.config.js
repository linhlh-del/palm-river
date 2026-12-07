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
    "https://my-stag.rever.vn/api/lead-distribution/public/lead/intake";
  const reverIntakeKey = (env.REVER_INTAKE_KEY || "").trim();
  let reverOrigin = "https://my-stag.rever.vn";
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
