import { useState, useEffect } from 'react';
import { useDataStore } from '../store/dataStore';
import { useAuthStore } from '../store/authStore';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Search, Plus, MoreVertical, Edit, Trash2, Calendar, DollarSign, CheckCircle } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Card } from '../components/ui/card';
import { collection, addDoc, doc, deleteDoc, updateDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Badge } from '../components/ui/badge';
import { format, parseISO } from 'date-fns';
import { formatCurrency } from '../lib/utils';
import { ProjectStatus } from '../types';
import { ConfirmModal } from '../components/ConfirmModal';

export default function Projects() {
  const { projects, clients, invoices, payments } = useDataStore();
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<any>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  // Form state
  const [projectName, setProjectName] = useState('');
  const [clientId, setClientId] = useState('');
  const [service, setService] = useState('');
  const [quantity, setQuantity] = useState('');
  const [rate, setRate] = useState('');
  const [amount, setAmount] = useState('');
  const [startDate, setStartDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [deadline, setDeadline] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [status, setStatus] = useState<ProjectStatus>('Inquiry');
  const [notes, setNotes] = useState('');

  // Auto-calculate amount
  useEffect(() => {
    if (quantity && rate) {
      const q = parseFloat(quantity) || 0;
      const r = parseFloat(rate) || 0;
      if (q > 0 && r > 0) {
        setAmount((q * r).toString());
      }
    }
  }, [quantity, rate]);

  const filteredProjects = projects.filter(p => 
    p.projectName.toLowerCase().includes(search.toLowerCase()) ||
    clients.find(c => c.id === p.clientId)?.name.toLowerCase().includes(search.toLowerCase())
  ).sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime());

  const openAddModal = () => {
    setEditingProject(null);
    setProjectName(''); setClientId(''); setService(''); setQuantity(''); setRate(''); setAmount(''); 
    setStartDate(format(new Date(), 'yyyy-MM-dd')); setDeadline(format(new Date(), 'yyyy-MM-dd')); 
    setStatus('Inquiry'); setNotes('');
    setIsModalOpen(true);
  };

  const openEditModal = (project: any) => {
    setEditingProject(project);
    setProjectName(project.projectName); setClientId(project.clientId); setService(project.service); 
    setQuantity(project.quantity?.toString() || ''); setRate(project.rate?.toString() || ''); setAmount(project.amount.toString()); 
    setStartDate(project.startDate); setDeadline(project.deadline); 
    setStatus(project.status); setNotes(project.notes);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientId) { alert('Please select a client'); return; }
    
    const data = {
      projectName, clientId, service, quantity: parseFloat(quantity) || 0, rate: parseFloat(rate) || 0, amount: parseFloat(amount) || 0, startDate, deadline, status, notes,
      userId: user.uid,
      updatedAt: Date.now()
    };

    if (editingProject) {
      await updateDoc(doc(db, 'projects', editingProject.id), data);
    } else {
      await addDoc(collection(db, 'projects'), { ...data, createdAt: Date.now() });
    }
    setIsModalOpen(false);
  };

  const handleDelete = async () => {
    if (deleteId) {
      // Find invoices for this project
      const projectInvoices = invoices.filter(i => i.projectId === deleteId);
      
      // Delete payments for these invoices
      for (const inv of projectInvoices) {
        const invPayments = payments.filter(p => p.invoiceId === inv.id);
        for (const payment of invPayments) {
          await deleteDoc(doc(db, 'payments', payment.id));
        }
        // Delete the invoice itself
        await deleteDoc(doc(db, 'invoices', inv.id));
      }
      
      await deleteDoc(doc(db, 'projects', deleteId));
      setDeleteId(null);
    }
  };

  const generateInvoice = (project: any) => {
    // Navigate to invoice creation pre-filled
    navigate(`/invoices?new=true&projectId=${project.id}`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">Projects</h1>
        <Button onClick={openAddModal}>
          <Plus className="w-4 h-4 mr-2" />
          New Project
        </Button>
      </div>

      <Card className="p-4">
        <div className="flex flex-col sm:flex-row justify-between gap-4 mb-4">
          <div className="relative w-full max-w-sm">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <Input 
              placeholder="Search projects..." 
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
                <th className="px-6 py-3 font-medium">Project</th>
                <th className="px-6 py-3 font-medium">Client</th>
                <th className="px-6 py-3 font-medium">Timeline</th>
                <th className="px-6 py-3 font-medium">Amount</th>
                <th className="px-6 py-3 font-medium">Status</th>
                <th className="px-6 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredProjects.map(project => {
                const client = clients.find(c => c.id === project.clientId);
                return (
                  <tr key={project.id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="font-medium text-gray-900">{project.projectName}</div>
                      <div className="text-gray-500 text-xs">{project.service}</div>
                    </td>
                    <td className="px-6 py-4">
                      <Link to={`/clients/${client?.id}`} className="hover:underline hover:text-[#781213]">
                        {client?.name || 'Unknown'}
                      </Link>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-gray-600">
                        <Calendar className="w-3 h-3" />
                        <span>{format(parseISO(project.deadline), 'MMM d, yyyy')}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 font-medium">
                      {formatCurrency(project.amount)}
                    </td>
                    <td className="px-6 py-4">
                      <Badge variant={
                        project.status === 'Completed' ? 'success' :
                        project.status === 'Ongoing' ? 'default' :
                        project.status === 'Waiting for Client' ? 'warning' : 'secondary'
                      }>
                        {project.status}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-2 items-center">
                        <Button size="sm" variant="outline" className="text-xs h-7 mr-2 border-[#781213] text-[#781213] hover:bg-[#781213] hover:text-white" onClick={() => generateInvoice(project)}>
                          Generate Invoice
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => openEditModal(project)}>
                          <Edit className="w-4 h-4 text-gray-500" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => setDeleteId(project.id)}>
                          <Trash2 className="w-4 h-4 text-red-500" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredProjects.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-gray-500">
                    No projects found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <ConfirmModal 
        isOpen={!!deleteId} 
        title="Delete Project" 
        message="Are you sure you want to delete this project? This action cannot be undone." 
        onConfirm={handleDelete} 
        onCancel={() => setDeleteId(null)} 
      />

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <Card className="w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-white">
              <h2 className="text-xl font-semibold">{editingProject ? 'Edit Project' : 'New Project'}</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-500 hover:text-gray-700">✕</button>
            </div>
            <div className="p-6 overflow-y-auto">
              <form id="project-form" onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Project Name *</label>
                  <Input required value={projectName} onChange={e => setProjectName(e.target.value)} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Client *</label>
                    <select 
                      required 
                      value={clientId} 
                      onChange={e => setClientId(e.target.value)}
                      className="flex h-9 w-full rounded-lg border border-gray-200 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#781213]"
                    >
                      <option value="">Select a client...</option>
                      {clients.map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Service Type</label>
                    <Input value={service} onChange={e => setService(e.target.value)} placeholder="e.g. Logo Design" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Quantity</label>
                    <Input type="number" step="0.01" value={quantity} onChange={e => setQuantity(e.target.value)} placeholder="e.g. 5" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Rate</label>
                    <Input type="number" step="0.01" value={rate} onChange={e => setRate(e.target.value)} placeholder="e.g. 50" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Price/Amount</label>
                    <Input type="number" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Status</label>
                    <select 
                      value={status} 
                      onChange={e => setStatus(e.target.value as ProjectStatus)}
                      className="flex h-9 w-full rounded-lg border border-gray-200 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#781213]"
                    >
                      <option value="Inquiry">Inquiry</option>
                      <option value="Ongoing">Ongoing</option>
                      <option value="Waiting for Client">Waiting for Client</option>
                      <option value="Completed">Completed</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Start Date</label>
                    <Input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Deadline</label>
                    <Input type="date" value={deadline} onChange={e => setDeadline(e.target.value)} />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Notes</label>
                  <textarea 
                    className="w-full rounded-lg border border-gray-200 p-3 text-sm focus:outline-none focus:ring-1 focus:ring-[#781213]"
                    rows={3}
                    value={notes} onChange={e => setNotes(e.target.value)}
                  />
                </div>
              </form>
            </div>
            <div className="p-6 border-t border-gray-100 bg-gray-50 flex justify-end gap-3 mt-auto">
              <Button variant="outline" onClick={() => setIsModalOpen(false)}>Cancel</Button>
              <Button type="submit" form="project-form">{editingProject ? 'Save Changes' : 'Create Project'}</Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
