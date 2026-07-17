import { useState, useEffect, useRef } from 'react';
import { useDataStore } from '../store/dataStore';
import { useAuthStore } from '../store/authStore';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Search, Plus, Edit, Trash2, FileText, Download } from 'lucide-react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { Card } from '../components/ui/card';
import { collection, addDoc, doc, deleteDoc, updateDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Badge } from '../components/ui/badge';
import { format, parseISO } from 'date-fns';
import { formatCurrency } from '../lib/utils';
import { InvoiceStatus, InvoiceItem } from '../types';
import { ConfirmModal } from '../components/ConfirmModal';

export default function Invoices() {
  const { invoices, projects, clients, payments } = useDataStore();
  const { user, profile } = useAuthStore();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const generatingRef = useRef(false);

  const filteredInvoices = invoices.filter(i => 
    i.invoiceNumber.toLowerCase().includes(search.toLowerCase()) ||
    clients.find(c => c.id === i.clientId)?.name.toLowerCase().includes(search.toLowerCase())
  ).sort((a, b) => b.createdAt - a.createdAt);

  useEffect(() => {
    if (searchParams.get('new') === 'true' && searchParams.get('projectId') && !generatingRef.current) {
      generatingRef.current = true;
      handleAutoGenerate(searchParams.get('projectId')!);
    }
  }, [searchParams, projects, clients]);

  const handleAutoGenerate = async (projectId: string) => {
    // Check if invoice already exists for this project
    const existing = invoices.find(i => i.projectId === projectId);
    if (existing) {
      navigate(`/invoices/${existing.id}`);
      return;
    }

    const project = projects.find(p => p.id === projectId);
    if (!project) return;
    
    const client = clients.find(c => c.id === project.clientId);
    if (!client) return;

    // Generate Invoice Number
    const prefix = profile?.invoicePrefix || 'INV';
    const year = new Date().getFullYear();
    const count = invoices.length + 1;
    const invoiceNumber = `${prefix}-${year}-${count.toString().padStart(3, '0')}`;

    const items: InvoiceItem[] = [
      {
        id: Date.now().toString(),
        description: project.service || project.projectName,
        quantity: project.quantity || 1,
        price: project.rate || project.amount,
        total: project.amount
      }
    ];

    const data = {
      invoiceNumber,
      projectId: project.id,
      clientId: client.id,
      issueDate: format(new Date(), 'yyyy-MM-dd'),
      dueDate: format(new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), 'yyyy-MM-dd'), // +14 days
      subtotal: project.amount,
      discount: 0,
      tax: 0,
      total: project.amount,
      paid: 0,
      due: project.amount,
      status: 'Unpaid' as InvoiceStatus,
      items,
      userId: user.uid,
      createdAt: Date.now()
    };

    const docRef = await addDoc(collection(db, 'invoices'), data);
    navigate(`/invoices/${docRef.id}`);
  };

  const handleDelete = async () => {
    if (deleteId) {
      const invPayments = payments.filter(p => p.invoiceId === deleteId);
      for (const payment of invPayments) {
        await deleteDoc(doc(db, 'payments', payment.id));
      }
      await deleteDoc(doc(db, 'invoices', deleteId));
      setDeleteId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">Invoices</h1>
      </div>

      <Card className="p-4">
        <div className="flex flex-col sm:flex-row justify-between gap-4 mb-4">
          <div className="relative w-full max-w-sm">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <Input 
              placeholder="Search invoices..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-gray-500 uppercase bg-gray-50/50 border-b border-gray-100">
              <tr>
                <th className="px-6 py-3 font-medium">Invoice</th>
                <th className="px-6 py-3 font-medium">Client</th>
                <th className="px-6 py-3 font-medium">Issue Date</th>
                <th className="px-6 py-3 font-medium">Amount</th>
                <th className="px-6 py-3 font-medium">Status</th>
                <th className="px-6 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredInvoices.map(invoice => {
                const client = clients.find(c => c.id === invoice.clientId);
                return (
                  <tr key={invoice.id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                    <td className="px-6 py-4">
                      <Link to={`/invoices/${invoice.id}`} className="font-medium text-gray-900 hover:text-[#781213] hover:underline flex items-center gap-2">
                        <FileText className="w-4 h-4 text-gray-400" />
                        {invoice.invoiceNumber}
                      </Link>
                    </td>
                    <td className="px-6 py-4">
                      <Link to={`/clients/${client?.id}`} className="hover:underline hover:text-[#781213]">
                        {client?.name || 'Unknown'}
                      </Link>
                    </td>
                    <td className="px-6 py-4 text-gray-600">
                      {format(parseISO(invoice.issueDate), 'MMM d, yyyy')}
                    </td>
                    <td className="px-6 py-4 font-medium">
                      {formatCurrency(invoice.total)}
                    </td>
                    <td className="px-6 py-4">
                      <Badge variant={
                        invoice.status === 'Paid' ? 'success' : 
                        invoice.status === 'Unpaid' ? 'destructive' : 
                        invoice.status === 'Draft' ? 'secondary' : 'warning'
                      }>
                        {invoice.status}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-2 items-center">
                        <Button variant="ghost" size="icon" onClick={() => navigate(`/invoices/${invoice.id}`)}>
                          <Edit className="w-4 h-4 text-gray-500" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => setDeleteId(invoice.id)}>
                          <Trash2 className="w-4 h-4 text-red-500" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredInvoices.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-gray-500">
                    No invoices found. Generate one from a completed project.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <ConfirmModal 
        isOpen={!!deleteId} 
        title="Delete Invoice" 
        message="Are you sure you want to delete this invoice? This action cannot be undone." 
        onConfirm={handleDelete} 
        onCancel={() => setDeleteId(null)} 
      />
    </div>
  );
}
