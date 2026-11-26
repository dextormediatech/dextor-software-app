import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';

/**
 * Generates a PDF from HTML, writes base64 directly to a shareable cache file,
 * and opens the native share sheet (falling back to Print/Save PDF dialog).
 */
export async function shareOrPrintPdf({
  html,
  fileName = 'Quotation',
  base64: existingBase64,
  uri: existingUri,
}) {
  let pdfBase64 = existingBase64;
  let targetUri = existingUri;

  if (!pdfBase64 && html) {
    const printed = await Print.printToFileAsync({ html, base64: true });
    pdfBase64 = printed.base64;
    targetUri = printed.uri;
  }

  const safeName = String(fileName).replace(/[^a-zA-Z0-9_-]/g, '_');

  if (pdfBase64) {
    try {
      const destFile = new File(Paths.cache, `${safeName}.pdf`);
      if (destFile.exists) {
        destFile.delete();
      }
      destFile.create();
      destFile.write(pdfBase64, { encoding: 'base64' });
      targetUri = destFile.uri;
    } catch (writeErr) {
      console.warn('PDF cache write skipped:', writeErr);
    }
  }

  if (targetUri) {
    try {
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(targetUri, {
          mimeType: 'application/pdf',
          dialogTitle: `Share ${safeName}`,
          UTI: 'com.adobe.pdf',
        });
        return;
      }
    } catch (shareErr) {
      console.warn('Sharing.shareAsync failed, falling back to Print.printAsync:', shareErr);
    }
  }

  // Fallback: native Print / Save as PDF dialog
  if (html) {
    await Print.printAsync({ html });
  }
}
