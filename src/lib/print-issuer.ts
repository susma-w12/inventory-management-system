// Identity printed on the distributor's purchase order and tax invoice documents.
export interface PrintIssuer {
  name: string;
  panVat?: string | null;
  address?: string | null;
  city?: string | null;
  phone?: string | null;
  email?: string | null;
  territory?: string | null;
  godownName?: string | null;
}
