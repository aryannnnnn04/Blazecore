import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

/**
 * Requests a PDF from the backend and delivers it to the user:
 * - Web: triggers a browser download.
 * - Native (iOS/Android): saves to cache and opens the share sheet.
 */
export async function downloadPdf(url: string, body: unknown, filename: string): Promise<void> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    throw new Error(`PDF request failed with status ${response.status}`);
  }

  if (Platform.OS === 'web') {
    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(objectUrl);
    return;
  }

  const bytes = new Uint8Array(await response.arrayBuffer());
  const file = new File(Paths.cache, filename);
  if (file.exists) {
    file.delete();
  }
  file.write(bytes);

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, {
      mimeType: 'application/pdf',
      dialogTitle: filename,
    });
  }
}
