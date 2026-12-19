export async function onRequest(context) {
  const response = await context.next();
  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("text/html")) return response;
  return new HTMLRewriter()
    .on("head", {
      element(element) {
        element.prepend('<script src="/wishes-preserve.js"></script>', { html: true });
      }
    })
    .on("body", {
      element(element) {
        element.append('<script defer src="/family-popup.js"></script>', { html: true });
      }
    })
    .transform(response);
}
