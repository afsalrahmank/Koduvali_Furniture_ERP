export type ReportStatus = string;

export interface ReportSummaryCard {
  label: string;
  value: string;
  icon: string;
  accent: string;
  background?: string;
}

export interface ReportPaymentCard extends ReportSummaryCard {
  subtext?: string;
}

export interface ReportRecord {
  id: string;
  date: string;
  time: string;
  referenceNumber: string;
  partyName: string;
  partyPhone: string;
  transaction: string;
  paymentType: string;
  amount: string;
  balance: string;
  status: ReportStatus;
  profitColor?: string;
  [key: string]: string | undefined;
}

export interface ReportColumn<T = unknown> {
  key: string;
  label: string;
  sortable?: boolean;
  sortKey?: string;
  align?: 'left' | 'center' | 'right';
  render?: (record: T) => React.ReactNode;
}


