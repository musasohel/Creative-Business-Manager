import { useParams, useNavigate } from 'react-router-dom';
import { useDataStore } from '../store/dataStore';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { ArrowLeft, Mail, Phone, MapPin, Building, Calendar, DollarSign, FileText } from 'lucide-react';
import { Badge } from '../components/ui/badge';
import { format, parseISO } from 'date-fns';
import { formatCurrency } from '../lib/utils';
import { Link } from 'react-router-dom';

export default function ClientDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { clients, projects, invoices } = useDataStore();

  const client = clients.find(c => c.id === id);
  if (!client) return <div>Client not found</div>;

  const clientProjects = projects.filter(p => p.clientId === client.id);
  const clientInvoices = invoices.filter(i => i.clientId === client.id);

  const totalRevenue = clientInvoices.reduce((sum, i) => sum + i.total, 0);
  const totalPaid = clientInvoices.reduce((sum, i) => sum + i.paid, 0);
  const totalDue = clientInvoices.reduce((sum, i) => sum + i.due, 0);

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex items-center gap-4">
        <Button variant="ghost" onClick={() => navigate('/clients')} className="-ml-4 text-gray-500">
          <ArrowLeft className="w-4 h-4 mr-2" /> Back to Clients
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left Col: Details */}
        <div className="md:col-span-1 space-y-6">
          <Card>
            <div className="p-6 border-b border-gray-100 flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center text-xl font-bold text-gray-600">
                {client.name.charAt(0)}
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-900">{client.name}</h2>
                {client.company && (
                  <div className="flex items-center text-sm text-gray-500 mt-1">
                    <Building className="w-3 h-3 mr-1" /> {client.company}
                  </div>
                )}
              </div>
            </div>
            <div className="p-6 space-y-4 text-sm">
              {client.email && (
                <div className="flex items-start gap-3 text-gray-600">
                  <Mail className="w-4 h-4 mt-0.5 text-gray-400" />
                  <a href={`mailto:${client.email}`} className="hover:text-[#781213] hover:underline">{client.email}</a>
                </div>
              )}
              {client.phone && (
                <div className="flex items-start gap-3 text-gray-600">
                  <Phone className="w-4 h-4 mt-0.5 text-gray-400" />
                  <a href={`tel:${client.phone}`} className="hover:text-[#781213] hover:underline">{client.phone}</a>
                </div>
              )}
              {client.address && (
                <div className="flex items-start gap-3 text-gray-600">
                  <MapPin className="w-4 h-4 mt-0.5 text-gray-400" />
                  <span className="whitespace-pre-wrap">{client.address}</span>
                </div>
              )}
            </div>
            {client.notes && (
              <div className="p-6 pt-0 border-t border-gray-100 mt-4 pt-4 text-sm">
                <div className="font-medium text-gray-900 mb-2">Notes</div>
                <div className="text-gray-600 whitespace-pre-wrap">{client.notes}</div>
              </div>
            )}
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Financial Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-500">Total Billed</span>
                <span className="font-semibold text-gray-900">{formatCurrency(totalRevenue)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-500">Total Paid</span>
                <span className="font-semibold text-emerald-600">{formatCurrency(totalPaid)}</span>
              </div>
              <div className="flex justify-between items-center pt-3 border-t border-gray-100">
                <span className="text-sm font-medium text-gray-900">Total Due</span>
                <span className="font-bold text-[#781213]">{formatCurrency(totalDue)}</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Col: Projects & Invoices */}
        <div className="md:col-span-2 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Projects ({clientProjects.length})</CardTitle>
              <Button size="sm" onClick={() => navigate('/projects')}>View All</Button>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {clientProjects.length === 0 && (
                  <div className="text-sm text-gray-500 py-4 text-center">No projects for this client yet.</div>
                )}
                {clientProjects.sort((a, b) => b.createdAt - a.createdAt).map(project => (
                  <div key={project.id} className="flex justify-between items-start border-b border-gray-100 last:border-0 pb-4 last:pb-0">
                    <div>
                      <div className="font-medium text-gray-900">{project.projectName}</div>
                      <div className="text-sm text-gray-500 flex items-center gap-2 mt-1">
                        <Calendar className="w-3 h-3" />
                        {format(parseISO(project.deadline), 'MMM d, yyyy')}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-medium text-gray-900 mb-1">{formatCurrency(project.amount)}</div>
                      <Badge variant={
                        project.status === 'Completed' ? 'success' :
                        project.status === 'Ongoing' ? 'default' :
                        project.status === 'Waiting for Client' ? 'warning' : 'secondary'
                      }>{project.status}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Invoices ({clientInvoices.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {clientInvoices.length === 0 && (
                  <div className="text-sm text-gray-500 py-4 text-center">No invoices for this client yet.</div>
                )}
                {clientInvoices.sort((a, b) => b.createdAt - a.createdAt).map(invoice => (
                  <div key={invoice.id} className="flex justify-between items-center border-b border-gray-100 last:border-0 pb-4 last:pb-0">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-gray-50 border border-gray-100 flex items-center justify-center text-gray-400">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div>
                        <Link to={`/invoices/${invoice.id}`} className="font-medium text-gray-900 hover:text-[#781213] hover:underline">
                          {invoice.invoiceNumber}
                        </Link>
                        <div className="text-sm text-gray-500">
                          {format(parseISO(invoice.issueDate), 'MMM d, yyyy')}
                        </div>
                      </div>
                    </div>
                    <div className="text-right flex items-center gap-4">
                      <div className="font-medium text-gray-900">{formatCurrency(invoice.total)}</div>
                      <Badge variant={
                        invoice.status === 'Paid' ? 'success' : 
                        invoice.status === 'Unpaid' ? 'destructive' : 
                        invoice.status === 'Draft' ? 'secondary' : 'warning'
                      }>
                        {invoice.status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
