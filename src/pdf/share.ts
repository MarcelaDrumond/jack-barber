import * as Print   from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Linking }  from 'react-native';
import { buildQuickPDF, buildExecutivePDF } from './template';
import type { TopItem, VariableExpenseItem } from './template';
import type { CashSummary } from '../store/types';

interface ShareOptions {
  summary: CashSummary;
  periodo: string;
  emitidoEm: string;
  logoBase64?: string;
  mode: 'QUICK' | 'EXECUTIVE';
  percentualMensal?: number;
  metaMensal?: number;
  metaDiaria?: number;
  realizadoHoje?: number;
  topItens?: TopItem[];
  variableExpenses?: VariableExpenseItem[];
}

export async function generateAndSharePDF(opts: ShareOptions): Promise<void> {
  const html =
    opts.mode === 'QUICK'
      ? buildQuickPDF(opts)
      : buildExecutivePDF(opts);

  const { uri } = await Print.printToFileAsync({ html, base64: false });
  await Sharing.shareAsync(uri, {
    mimeType: 'application/pdf',
    dialogTitle: 'Compartilhar Relatório Jack Barber',
    UTI: 'com.adobe.pdf',
  });
}

export async function shareViaWhatsApp(opts: ShareOptions): Promise<void> {
  const html =
    opts.mode === 'QUICK'
      ? buildQuickPDF(opts)
      : buildExecutivePDF(opts);

  const { uri } = await Print.printToFileAsync({ html, base64: false });
  const waUrl = `whatsapp://send?text=Relatório Jack Barber — ${opts.periodo}`;
  const canOpen = await Linking.canOpenURL(waUrl);
  if (canOpen) {
    await Sharing.shareAsync(uri, { mimeType: 'application/pdf' });
  } else {
    await Sharing.shareAsync(uri, { mimeType: 'application/pdf' });
  }
}
