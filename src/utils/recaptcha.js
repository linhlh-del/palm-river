const siteKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY;
let apiReady;

export function loadRecaptcha() {
  if (window.grecaptcha?.execute) return Promise.resolve(window.grecaptcha);
  if (!apiReady) {
    apiReady = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.async = true;
      script.src = "https://www.google.com/recaptcha/api.js?hl=en&render=" + encodeURIComponent(siteKey || "explicit");
      script.onload = () => window.grecaptcha.ready(() => resolve(window.grecaptcha));
      script.onerror = () => {
        apiReady = undefined;
        script.remove();
        reject(new Error("reCAPTCHA unavailable"));
      };
      document.head.appendChild(script);
    });
  }
  return apiReady;
}

export async function getRecaptchaToken() {
  if (!siteKey) return null;
  let timer;
  try {
    return await Promise.race([
      loadRecaptcha().then(api => api.execute(siteKey, { action: "generate_lead" })),
      new Promise(resolve => { timer = setTimeout(() => resolve(null), 3500); }),
    ]);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
