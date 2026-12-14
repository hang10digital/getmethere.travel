import * as Print from 'expo-print';

/** Phones: the system print sheet, which can also save or share the itinerary as a PDF. */
export async function printHtml(html: string, _title: string): Promise<void> {
  await Print.printAsync({ html });
}
