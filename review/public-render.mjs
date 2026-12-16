import assert from "node:assert/strict";

const origin = process.argv[2] ?? "http://127.0.0.1:4189";
for (const [path, title] of [
  ["/", "MyVila"],
  ["/login", "Sign in"],
]) {
  const response = await fetch(new URL(path, origin));
  assert.equal(response.status, 200, `${path} HTTP status`);
  const html = await response.text();
  assert.match(
    html,
    new RegExp(`<title>[^<]*${title}`, "i"),
    `${path} must have a server-rendered title`,
  );
  if (path === "/") {
    assert.match(html, /Better living/, "Landing content must be present without JavaScript");
    assert.match(
      html,
      /<link[^>]*rel="canonical"[^>]*href="https:\/\/myvila\.vilanow\.com\/?"/,
      "Production canonical URL",
    );
  } else {
    assert.match(html, /Sign in/, "Login form must render without JavaScript");
    assert.match(html, /noindex, nofollow/, "Login must not be indexed");
  }
  console.log(`PASS: ${path} renders content and metadata without JavaScript`);
}
const privateResponse = await fetch(new URL("/app/resident", origin));
const privateHtml = await privateResponse.text();
assert.match(privateHtml, /noindex, nofollow/, "Private pages must not be indexed");
assert.doesNotMatch(
  privateHtml,
  /Your invites|Outstanding levies/,
  "Private content must not render for anonymous visitors",
);
console.log("PASS: anonymous private page has no resident data and is not indexable");
