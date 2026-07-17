import { useDataStore } from '../store/dataStore';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { formatCurrency } from '../lib/utils';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { format, parseISO } from 'date-fns';
import { DollarSign, ArrowUpRight, ArrowDownRight, Clock } from 'lucide-react';

export default function Reports() {
  const { projects, payments, invoices } = useDataStore();

  const totalIncome = projects.reduce((sum, p) => sum + p.amount, 0);
  const totalPending = invoices.filter(i => i.status !== 'Paid' && i.status !== 'Draft').reduce((sum, i) => sum + i.due, 0);

  // Group by month
  const monthlyDataMap = new Map();
  
  projects.forEach(p => {
    const month = format(parseISO(p.startDate), 'MMM yyyy');
    if (!monthlyDataMap.has(month)) {
      monthlyDataMap.set(month, { name: month, income: 0, pending: 0 });
    }
    const data = monthlyDataMap.get(month);
    data.income += p.amount;
  });

  invoices.forEach(i => {
    if (i.status === 'Paid' || i.status === 'Draft') return;
    const month = format(parseISO(i.issueDate), 'MMM yyyy');
    if (!monthlyDataMap.has(month)) {
      monthlyDataMap.set(month, { name: month, income: 0, pending: 0 });
    }
    const data = monthlyDataMap.get(month);
    data.pending += i.due;
  });

  // Sort chronologically (rough approximation since names are strings)
  const chartData = Array.from(monthlyDataMap.values()).reverse().slice(0, 12);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight text-gray-900">Reports</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Total Income (All Time)</CardTitle>
            <DollarSign className="w-4 h-4 text-gray-400" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-gray-900">{formatCurrency(totalIncome)}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Total Pending Payments</CardTitle>
            <Clock className="w-4 h-4 text-gray-400" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-amber-600">{formatCurrency(totalPending)}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Income vs Pending (Monthly)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[400px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#6B7280', fontSize: 12}} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#6B7280', fontSize: 12}} tickFormatter={(val) => "$" + val} />
                <Tooltip 
                  cursor={{fill: '#F3F4F6'}}
                  contentStyle={{borderRadius: '8px', border: '1px solid #E5E7EB', boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)'}}
                  formatter={(value: number, name: string) => [formatCurrency(value), name === 'income' ? 'Income' : 'Pending']}
                />
                <Bar dataKey="income" fill="#10B981" radius={[4, 4, 0, 0]} maxBarSize={40} name="income" />
                <Bar dataKey="pending" fill="#F59E0B" radius={[4, 4, 0, 0]} maxBarSize={40} name="pending" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
