/**
 * Web: prints a standalone HTML document through a hidden frame, so the browser's own print dialog
 * opens on it (with "Save as PDF") rather than on the page you're looking at. The file name the
 * dialog suggests comes from the page title, so it's set to the document's title while printing.
 */
export async function printHtml(html: string, title: string): Promise<void> {
  if (typeof document === 'undefined') return;
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden;';
  document.body.appendChild(frame);
  const doc = frame.contentDocument;
  const win = frame.contentWindow;
  if (!doc || !win) {
    frame.remove();
    throw new Error("This browser wouldn't open the print view.");
  }
  doc.open();
  doc.write(html);
  doc.close();
  // Wait for ticket photos (and fonts) so they make it onto the paper.
  const images = Array.from(doc.images);
  await Promise.race([
    Promise.all(images.map((img) => (img.complete ? Promise.resolve() : new Promise((done) => ((img.onload = done), (img.onerror = done)))))),
    new Promise((done) => setTimeout(done, 8000)),
  ]);
  await doc.fonts?.ready.catch(() => undefined);
  const before = document.title;
  document.title = title;
  const cleanUp = () => {
    document.title = before;
    setTimeout(() => frame.remove(), 1000);
  };
  win.addEventListener('afterprint', cleanUp, { once: true });
  win.focus();
  win.print();
  // Some browsers don't fire afterprint; print() blocks until the dialog closes in most, so tidy up anyway.
  setTimeout(() => {
    document.title = before;
  }, 2000);
  setTimeout(() => frame.isConnected && frame.remove(), 60_000);
}
