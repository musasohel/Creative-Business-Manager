import { create } from 'zustand';
import { Client, Project, Invoice, Payment } from '../types';

interface DataState {
  clients: Client[];
  projects: Project[];
  invoices: Invoice[];
  payments: Payment[];
  setClients: (clients: Client[]) => void;
  setProjects: (projects: Project[]) => void;
  setInvoices: (invoices: Invoice[]) => void;
  setPayments: (payments: Payment[]) => void;
}

export const useDataStore = create<DataState>((set) => ({
  clients: [],
  projects: [],
  invoices: [],
  payments: [],
  setClients: (clients) => set({ clients }),
  setProjects: (projects) => set({ projects }),
  setInvoices: (invoices) => set({ invoices }),
  setPayments: (payments) => set({ payments }),
}));
