import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import type { TicketWithEntries } from '@/types/weighing';
import { buildCsvFileName, buildTicketCsvContent } from '@/utils/csvContent';
import { buildTicketPrintHtml } from '@/utils/pdfHtmlTemplate';

export async function exportAndShareTicketCsv(
  ticketWithEntries: TicketWithEntries
): Promise<void> {
  const fileName = buildCsvFileName(ticketWithEntries);
  const csvContent = buildTicketCsvContent(ticketWithEntries);

  if (Platform.OS === 'web') {
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(url);
    return;
  }

  const file = new File(Paths.cache, fileName);
  file.create({ overwrite: true });
  await file.write(csvContent);

  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(file.uri, {
      mimeType: 'text/csv',
      dialogTitle: `Chia sẻ phiếu cân Excel/CSV - ${fileName}`,
      UTI: 'public.comma-separated-values-text',
    });
  }
}

export async function printTicketPdf(
  ticketWithEntries: TicketWithEntries
): Promise<void> {
  const html = buildTicketPrintHtml(ticketWithEntries);
  await Print.printAsync({ html });
}
