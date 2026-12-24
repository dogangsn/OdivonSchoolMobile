export interface LegalInline {
  text: string;
  b?: boolean;
  to?: string;
}
export type LegalBlock =
  | { t: 'p' | 'h2'; parts: LegalInline[] }
  | { t: 'ul' | 'ol'; items: LegalInline[][] }
  | { t: 'dl'; rows: string[][] }
  | { t: 'table'; rows: string[][] }
  | { t: 'categories' }
  | { t: 'processors' };
