export interface UserProfile {
  id: string;
  email: string;
  displayName?: string;
  businessName?: string;
  businessLogo?: string;
  address?: string;
  phone?: string;
  website?: string;
  currency?: string;
  invoicePrefix?: string;
  defaultPaymentMethods?: string[];
}

export interface Client {
  id: string;
  userId: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  whatsapp: string;
  address: string;
  notes: string;
  createdAt: number;
}

export type ProjectStatus = 'Inquiry' | 'Ongoing' | 'Waiting for Client' | 'Completed';

export interface Project {
  id: string;
  userId: string;
  clientId: string;
  projectName: string;
  service: string;
  quantity?: number;
  rate?: number;
  amount: number;
  startDate: string; // ISO date string
  deadline: string; // ISO date string
  status: ProjectStatus;
  notes: string;
  createdAt: number;
}

export type InvoiceStatus = 'Draft' | 'Unpaid' | 'Partially Paid' | 'Paid' | 'Overdue';

export interface Invoice {
  id: string;
  userId: string;
  invoiceNumber: string;
  projectId: string;
  clientId: string;
  issueDate: string;
  dueDate: string;
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  paid: number;
  due: number;
  status: InvoiceStatus;
  items: InvoiceItem[];
  createdAt: number;
}

export interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  price: number;
  total: number;
}

export interface Payment {
  id: string;
  userId: string;
  invoiceId: string;
  amount: number;
  paymentMethod: string;
  transactionId: string;
  paymentDate: string;
  notes: string;
  createdAt: number;
}
