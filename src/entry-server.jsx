import { StrictMode } from "react";
import { prerenderToNodeStream } from "react-dom/static";
import { StaticRouter } from "react-router-dom";
import { PrerenderDataContext } from "./prerender-context.js";
import App from "./App.jsx";

export async function renderPage(url, { articles = null } = {}) {
  const { prelude } = await prerenderToNodeStream(
    <StrictMode>
      <PrerenderDataContext.Provider value={articles}>
        <StaticRouter location={url}>
          <App />
        </StaticRouter>
      </PrerenderDataContext.Provider>
    </StrictMode>,
  );

  const decoder = new TextDecoder();
  let html = "";
  for await (const chunk of prelude) {
    html += typeof chunk === "string" ? chunk : decoder.decode(chunk, { stream: true });
  }
  html += decoder.decode();
  return html;
}
