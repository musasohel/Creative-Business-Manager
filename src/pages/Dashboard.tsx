import { useDataStore } from '../store/dataStore';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Users, FolderKanban, DollarSign, Clock, CheckCircle } from 'lucide-react';
import { formatCurrency } from '../lib/utils';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { format, isThisMonth, parseISO } from 'date-fns';
import { Badge } from '../components/ui/badge';
import { Link } from 'react-router-dom';

export default function Dashboard() {
  const { clients, projects, invoices, payments } = useDataStore();

  const activeProjects = projects.filter(p => p.status === 'Ongoing' || p.status === 'Waiting for Client').length;
  
  const thisMonthRevenue = projects
    .filter(p => isThisMonth(parseISO(p.startDate)))
    .reduce((sum, p) => sum + p.amount, 0);

  const pendingPayments = invoices
    .filter(i => i.status !== 'Paid' && i.status !== 'Draft')
    .reduce((sum, i) => sum + i.due, 0);

  const totalPaid = invoices.reduce((sum, i) => sum + i.paid, 0);

  // Group revenue by month for chart (last 6 months)
  const monthlyRevenue = [...Array(6)].map((_, i) => {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    const month = format(d, 'MMM yyyy');
    const revenue = projects
      .filter(p => format(parseISO(p.startDate), 'MMM yyyy') === month)
      .reduce((sum, p) => sum + p.amount, 0);
    return { name: month, total: revenue };
  }).reverse();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">Dashboard</h1>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Total Clients</CardTitle>
            <Users className="w-4 h-4 text-gray-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{clients.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Active Projects</CardTitle>
            <FolderKanban className="w-4 h-4 text-gray-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activeProjects}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Revenue (This Month)</CardTitle>
            <DollarSign className="w-4 h-4 text-gray-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-[#781213]">{formatCurrency(thisMonthRevenue)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Pending Payments</CardTitle>
            <Clock className="w-4 h-4 text-gray-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600">{formatCurrency(pendingPayments)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Total Paid</CardTitle>
            <CheckCircle className="w-4 h-4 text-gray-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-600">{formatCurrency(totalPaid)}</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="col-span-2">
          <CardHeader>
            <CardTitle>Revenue Overview</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyRevenue}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#6B7280', fontSize: 12}} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#6B7280', fontSize: 12}} tickFormatter={(val) => "$" + val} />
                  <Tooltip 
                    cursor={{fill: '#F3F4F6'}}
                    contentStyle={{borderRadius: '8px', border: '1px solid #E5E7EB', boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)'}}
                    formatter={(value: number) => [formatCurrency(value), 'Revenue']}
                  />
                  <Bar dataKey="total" fill="#781213" radius={[4, 4, 0, 0]} maxBarSize={40} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Upcoming Deadlines</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {projects
                  .filter(p => p.status !== 'Completed')
                  .sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime())
                  .slice(0, 4)
                  .map(project => (
                    <div key={project.id} className="flex justify-between items-center border-b border-gray-100 last:border-0 pb-3 last:pb-0">
                      <div>
                        <Link to={`/projects`} className="font-medium hover:underline">{project.projectName}</Link>
                        <div className="text-xs text-gray-500">{format(parseISO(project.deadline), 'MMM d, yyyy')}</div>
                      </div>
                      <Badge variant="outline">{project.status}</Badge>
                    </div>
                  ))}
                {projects.length === 0 && (
                  <div className="text-sm text-gray-500 text-center py-4">No upcoming deadlines</div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recent Invoices</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {invoices
                  .sort((a, b) => b.createdAt - a.createdAt)
                  .slice(0, 4)
                  .map(invoice => (
                    <div key={invoice.id} className="flex justify-between items-center border-b border-gray-100 last:border-0 pb-3 last:pb-0">
                      <div>
                        <Link to={`/invoices/${invoice.id}`} className="font-medium hover:underline">{invoice.invoiceNumber}</Link>
                        <div className="text-xs text-gray-500">{formatCurrency(invoice.total)}</div>
                      </div>
                      <Badge variant={
                        invoice.status === 'Paid' ? 'success' : 
                        invoice.status === 'Unpaid' ? 'destructive' : 
                        invoice.status === 'Draft' ? 'secondary' : 'warning'
                      }>
                        {invoice.status}
                      </Badge>
                    </div>
                  ))}
                {invoices.length === 0 && (
                  <div className="text-sm text-gray-500 text-center py-4">No recent invoices</div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
