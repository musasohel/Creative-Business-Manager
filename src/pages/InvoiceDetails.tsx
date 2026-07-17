import { useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDataStore } from '../store/dataStore';
import { useAuthStore } from '../store/authStore';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Download, ArrowLeft, Printer, Plus, Trash2, DollarSign } from 'lucide-react';
import { formatCurrency } from '../lib/utils';
import { format, parseISO } from 'date-fns';
import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import { collection, addDoc, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Input } from '../components/ui/input';

export default function InvoiceDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { invoices, clients, projects, payments } = useDataStore();
  const { profile, user } = useAuthStore();
  const invoiceRef = useRef<HTMLDivElement>(null);
  
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Bank Transfer');
  const [transactionId, setTransactionId] = useState('');
  const [paymentDate, setPaymentDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  
  const [isAddItemModalOpen, setIsAddItemModalOpen] = useState(false);
  const [newItemDesc, setNewItemDesc] = useState('');
  const [newItemQty, setNewItemQty] = useState('');
  const [newItemRate, setNewItemRate] = useState('');

  const invoice = invoices.find(i => i.id === id);
  if (!invoice) return <div>Invoice not found</div>;

  const client = clients.find(c => c.id === invoice.clientId);
  const project = projects.find(p => p.id === invoice.projectId);
  const invoicePayments = payments.filter(p => p.invoiceId === invoice.id).sort((a, b) => b.createdAt - a.createdAt);

  const handleExportPDF = async () => {
    if (!invoiceRef.current) return;
    try {
      const dataUrl = await toPng(invoiceRef.current, { cacheBust: true, pixelRatio: 2 });
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'px',
        format: [invoiceRef.current.offsetWidth, invoiceRef.current.offsetHeight]
      });
      pdf.addImage(dataUrl, 'PNG', 0, 0, invoiceRef.current.offsetWidth, invoiceRef.current.offsetHeight);
      pdf.save(`${invoice.invoiceNumber}.pdf`);
    } catch (err) {
      console.error('Failed to generate PDF:', err);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const qty = parseFloat(newItemQty) || 1;
    const rate = parseFloat(newItemRate) || 0;
    const total = qty * rate;

    const newItem = {
      id: Date.now().toString(),
      description: newItemDesc,
      quantity: qty,
      price: rate,
      total: total
    };

    const newItems = [...invoice.items, newItem];
    const newSubtotal = newItems.reduce((acc, item) => acc + item.total, 0);
    const newTotal = newSubtotal + invoice.tax - invoice.discount;
    const newDue = newTotal - invoice.paid;
    
    let newStatus = invoice.status;
    if (newDue <= 0 && newTotal > 0) newStatus = 'Paid';
    else if (invoice.paid > 0 && newDue > 0) newStatus = 'Partially Paid';
    else if (newDue > 0 && invoice.paid === 0) newStatus = 'Unpaid';
    else if (newTotal === 0) newStatus = 'Draft';

    await updateDoc(doc(db, 'invoices', invoice.id), {
      items: newItems,
      subtotal: newSubtotal,
      total: newTotal,
      due: Math.max(newDue, 0),
      status: newStatus
    });

    setIsAddItemModalOpen(false);
    setNewItemDesc('');
    setNewItemQty('');
    setNewItemRate('');
  };

  const handleRemoveItem = async (itemId: string) => {
    const newItems = invoice.items.filter(item => item.id !== itemId);
    const newSubtotal = newItems.reduce((acc, item) => acc + item.total, 0);
    const newTotal = newSubtotal + invoice.tax - invoice.discount;
    const newDue = newTotal - invoice.paid;

    let newStatus = invoice.status;
    if (newDue <= 0 && newTotal > 0) newStatus = 'Paid';
    else if (invoice.paid > 0 && newDue > 0) newStatus = 'Partially Paid';
    else if (newDue > 0 && invoice.paid === 0) newStatus = 'Unpaid';
    else if (newTotal === 0) newStatus = 'Draft';

    await updateDoc(doc(db, 'invoices', invoice.id), {
      items: newItems,
      subtotal: newSubtotal,
      total: newTotal,
      due: Math.max(newDue, 0),
      status: newStatus
    });
  };

  const handleRemovePayment = async (paymentId: string, amount: number) => {
    await deleteDoc(doc(db, 'payments', paymentId));

    const newPaid = invoice.paid - amount;
    const newDue = invoice.total - newPaid;
    
    let newStatus = invoice.status;
    if (newDue <= 0 && invoice.total > 0) newStatus = 'Paid';
    else if (newPaid > 0 && newDue > 0) newStatus = 'Partially Paid';
    else if (newDue > 0 && newPaid === 0) newStatus = 'Unpaid';
    else if (invoice.total === 0) newStatus = 'Draft';

    await updateDoc(doc(db, 'invoices', invoice.id), {
      paid: Math.max(newPaid, 0),
      due: Math.max(newDue, 0),
      status: newStatus
    });
  };

  const handleAddPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(paymentAmount);
    if (!amt || amt <= 0) return;

    const data = {
      userId: user.uid,
      invoiceId: invoice.id,
      amount: amt,
      paymentMethod,
      transactionId,
      paymentDate,
      notes: '',
      createdAt: Date.now()
    };

    await addDoc(collection(db, 'payments'), data);

    const newPaid = invoice.paid + amt;
    const newDue = invoice.total - newPaid;
    let newStatus = invoice.status;
    if (newDue <= 0) newStatus = 'Paid';
    else if (newPaid > 0) newStatus = 'Partially Paid';

    await updateDoc(doc(db, 'invoices', invoice.id), {
      paid: newPaid,
      due: Math.max(newDue, 0),
      status: newStatus
    });

    setIsPaymentModalOpen(false);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 print:hidden">
        <Button variant="ghost" onClick={() => navigate('/invoices')} className="-ml-4 text-gray-500">
          <ArrowLeft className="w-4 h-4 mr-2" /> Back to Invoices
        </Button>
        <div className="flex gap-2">
          {invoice.status !== 'Paid' && (
            <Button onClick={() => setIsPaymentModalOpen(true)} className="bg-emerald-600 hover:bg-emerald-700 text-white">
              <DollarSign className="w-4 h-4 mr-2" /> Record Payment
            </Button>
          )}
          <Button variant="outline" onClick={handlePrint}>
            <Printer className="w-4 h-4 mr-2" /> Print
          </Button>
          <Button onClick={handleExportPDF}>
            <Download className="w-4 h-4 mr-2" /> Download PDF
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 print:block">
        <div className="md:col-span-2 print:w-full flex justify-center">
          {/* Letter Size Paper Approximation for Invoice */}
          <Card className="p-10 bg-[#FFFFFF] w-full max-w-[800px] aspect-[8.5/11] flex flex-col rounded-sm print:shadow-none print:border-none mx-auto" ref={invoiceRef}>
            {/* Header */}
            <div className="flex justify-between items-start pb-12">
              <div>
                {/* Logo */}
                {profile?.businessLogo ? (
                  <img src={profile.businessLogo} alt="Logo" className="h-20 object-contain mb-4" />
                ) : (
                  <div className="flex items-center gap-3 mb-4">
                    {/* Outline icon */}
                    <div className="w-12 h-12 border-[1.5px] border-[#0A2540] rounded-full flex items-center justify-center">
                      <div className="w-8 h-8 border-[1.5px] border-[#0A2540] rounded-full" />
                    </div>
                    <div>
                      <h1 className="text-3xl font-light tracking-widest text-[#0A2540]">
                        OUTLINE
                      </h1>
                      <div className="text-[14px] font-semibold tracking-[0.25em] text-[#0A2540]">
                        SOLUTION
                      </div>
                    </div>
                  </div>
                )}
              </div>
              <div className="text-left w-64">
                <h2 className="text-4xl font-bold text-black mb-6">Invoice</h2>
                <div className="text-[14px] text-black mb-1">Invoice No. {invoice.invoiceNumber}</div>
                <div className="text-[14px] text-black mb-8">Date: {format(parseISO(invoice.issueDate), 'MMM d, yyyy')}</div>
                
                <h3 className="text-[14px] font-bold text-black mb-2">Billed to:</h3>
                <div className="text-[14px] text-black">{client?.name || client?.company}</div>
                {client?.phone && <div className="text-[14px] text-black">{client.phone}</div>}
                {client?.email && <div className="text-[14px] text-black">{client.email}</div>}
                <div className="text-[14px] text-black whitespace-pre-wrap">{client?.address}</div>
              </div>
            </div>

            {/* Items */}
            <div className="py-8">
              <table className="w-full text-left">
                <thead className="border-b-2 border-black">
                  <tr>
                    <th className="py-4 font-bold text-black text-[14px]">Description</th>
                    <th className="py-4 font-bold text-black text-[14px] w-32 text-right">Rate</th>
                    <th className="py-4 font-bold text-black text-[14px] w-24 text-right">Quantity</th>
                    <th className="py-4 font-bold text-black text-[14px] w-32 text-right">Amount</th>
                    <th className="py-4 font-bold text-black text-[14px] w-10 text-right print:hidden"></th>
                  </tr>
                </thead>
                <tbody className="divide-y-0">
                  {invoice.items.map(item => (
                    <tr key={item.id} className="group">
                      <td className="py-4 text-black text-[14px]">{item.description}</td>
                      <td className="py-4 text-right text-black text-[14px]">{formatCurrency(item.price)}</td>
                      <td className="py-4 text-right text-black text-[14px]">{item.quantity}</td>
                      <td className="py-4 text-right text-black text-[14px]">{formatCurrency(item.total)}</td>
                      <td className="py-4 text-right print:hidden">
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => handleRemoveItem(item.id)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="mt-4 print:hidden">
                <Button variant="outline" size="sm" onClick={() => setIsAddItemModalOpen(true)} className="text-gray-500 border-gray-200">
                  <Plus className="w-4 h-4 mr-2" /> Add Item
                </Button>
              </div>
            </div>

            {/* Totals & Due Date */}
            <div className="flex justify-between py-6 mt-16 border-t-2 border-black">
              <div className="text-[14px] text-black">
                Due Date: {format(parseISO(invoice.dueDate), 'MMM d, yyyy')}
              </div>
              <div className="w-64 space-y-3">
                <div className="flex justify-between text-[14px] text-black">
                  <span>Total</span>
                  <span>{formatCurrency(invoice.total)}</span>
                </div>
                {invoice.tax > 0 && (
                  <div className="flex justify-between text-[14px] text-black">
                    <span>Tax</span>
                    <span>{formatCurrency(invoice.tax)}</span>
                  </div>
                )}
                {invoice.discount > 0 && (
                  <div className="flex justify-between text-[14px] text-black">
                    <span>Discount</span>
                    <span>-{formatCurrency(invoice.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[14px] font-bold text-black pt-2">
                  <span>Paid</span>
                  <span>{formatCurrency(invoice.paid)}</span>
                </div>
                <div className="flex justify-between text-[14px] font-bold text-[#781213] pt-2">
                  <span>Due</span>
                  <span>{formatCurrency(invoice.due)}</span>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="flex justify-between mt-auto pt-8">
              <div>
                <h3 className="text-[14px] font-bold text-black mb-4">Contact</h3>
                <div className="text-[14px] text-black mb-1">{profile?.phone || '+880 1908-139947'}</div>
                <div className="text-[14px] text-black mb-1">{profile?.email || 'outlinesolution2@gmail.com'}</div>
                <div className="text-[14px] text-black whitespace-pre-wrap">{profile?.address || 'Pahartoli, Chattogram, Bangladesh'}</div>
              </div>
              <div className="w-64">
                <h3 className="text-[14px] font-bold text-black mb-4">Payment Info</h3>
                <div className="text-[14px] text-black mb-1">{profile?.businessName || 'Mohammad Sohel'}</div>
                <div className="text-[14px] text-black mb-1">Mobile Bank: bKash</div>
                <div className="text-[14px] text-black">No: 01866-033422</div>
              </div>
            </div>
          </Card>
        </div>

        {/* Sidebar / Payment History (Hidden in Print) */}
        <div className="space-y-6 print:hidden">
          <Card>
            <div className="p-6 border-b border-gray-100 bg-gray-50">
              <h3 className="font-semibold text-gray-900">Payment Status</h3>
              <div className="mt-4 flex items-baseline gap-2">
                <span className="text-3xl font-bold text-gray-900">{formatCurrency(invoice.due)}</span>
                <span className="text-sm text-gray-500">due</span>
              </div>
              <div className="mt-4">
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className={`h-2 rounded-full ${invoice.status === 'Paid' ? 'bg-emerald-500' : 'bg-[#781213]'}`} 
                    style={{ width: `${(invoice.paid / invoice.total) * 100}%` }}
                  ></div>
                </div>
              </div>
            </div>
            <div className="p-6 space-y-4">
              <h4 className="text-sm font-medium text-gray-900">Payment History</h4>
              {invoicePayments.length === 0 ? (
                <div className="text-sm text-gray-500">No payments recorded yet.</div>
              ) : (
                <div className="space-y-4">
                  {invoicePayments.map(payment => (
                    <div key={payment.id} className="flex justify-between items-start text-sm group">
                      <div>
                        <div className="font-medium text-gray-900">{formatCurrency(payment.amount)}</div>
                        <div className="text-xs text-gray-500">{format(parseISO(payment.paymentDate), 'MMM d, yyyy')} • {payment.paymentMethod}</div>
                      </div>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => handleRemovePayment(payment.id, payment.amount)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>

      {/* Payment Modal */}
      {isPaymentModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 print:hidden">
          <Card className="w-full max-w-sm overflow-hidden flex flex-col">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-white">
              <h2 className="text-xl font-semibold">Record Payment</h2>
              <button onClick={() => setIsPaymentModalOpen(false)} className="text-gray-500 hover:text-gray-700">✕</button>
            </div>
            <div className="p-6 overflow-y-auto">
              <form id="payment-form" onSubmit={handleAddPayment} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Amount Received *</label>
                  <Input required type="number" step="0.01" max={invoice.due} value={paymentAmount} onChange={e => setPaymentAmount(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Payment Date *</label>
                  <Input required type="date" value={paymentDate} onChange={e => setPaymentDate(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Payment Method</label>
                  <select 
                    value={paymentMethod} 
                    onChange={e => setPaymentMethod(e.target.value)}
                    className="flex h-9 w-full rounded-lg border border-gray-200 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#781213]"
                  >
                    <option>Bank Transfer</option>
                    <option>PayPal</option>
                    <option>Wise</option>
                    <option>bKash</option>
                    <option>Nagad</option>
                    <option>Cash</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Transaction ID (Optional)</label>
                  <Input value={transactionId} onChange={e => setTransactionId(e.target.value)} />
                </div>
              </form>
            </div>
            <div className="p-6 border-t border-gray-100 bg-gray-50 flex justify-end gap-3 mt-auto">
              <Button variant="outline" onClick={() => setIsPaymentModalOpen(false)}>Cancel</Button>
              <Button type="submit" form="payment-form">Save Payment</Button>
            </div>
          </Card>
        </div>
      )}

      {/* Add Item Modal */}
      {isAddItemModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 print:hidden">
          <Card className="w-full max-w-sm overflow-hidden flex flex-col">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-white">
              <h2 className="text-xl font-semibold">Add Invoice Item</h2>
              <button onClick={() => setIsAddItemModalOpen(false)} className="text-gray-500 hover:text-gray-700">✕</button>
            </div>
            <div className="p-6 overflow-y-auto">
              <form id="add-item-form" onSubmit={handleAddItem} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Description *</label>
                  <Input required value={newItemDesc} onChange={e => setNewItemDesc(e.target.value)} placeholder="Item description" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Quantity *</label>
                    <Input required type="number" step="0.01" value={newItemQty} onChange={e => setNewItemQty(e.target.value)} placeholder="1" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Rate *</label>
                    <Input required type="number" step="0.01" value={newItemRate} onChange={e => setNewItemRate(e.target.value)} placeholder="0.00" />
                  </div>
                </div>
              </form>
            </div>
            <div className="p-6 border-t border-gray-100 bg-gray-50 flex justify-end gap-3 mt-auto">
              <Button variant="outline" onClick={() => setIsAddItemModalOpen(false)}>Cancel</Button>
              <Button type="submit" form="add-item-form">Add Item</Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
