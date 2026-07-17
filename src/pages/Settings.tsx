import { useState } from 'react';
import { useAuthStore } from '../store/authStore';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Card } from '../components/ui/card';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';

export default function Settings() {
  const { profile, user, setProfile } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');

  // Form state
  const [businessName, setBusinessName] = useState(profile?.businessName || '');
  const [businessLogo, setBusinessLogo] = useState(profile?.businessLogo || '');
  const [address, setAddress] = useState(profile?.address || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [email, setEmail] = useState(profile?.email || '');
  const [website, setWebsite] = useState(profile?.website || '');
  const [currency, setCurrency] = useState(profile?.currency || 'USD');
  const [invoicePrefix, setInvoicePrefix] = useState(profile?.invoicePrefix || 'INV');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSuccess('');
    
    try {
      const data = {
        businessName, businessLogo, address, phone, email, website, currency, invoicePrefix
      };
      await updateDoc(doc(db, 'users', user.uid), data);
      setProfile({ ...profile, ...data });
      setSuccess('Settings saved successfully!');
    } catch (err: any) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold tracking-tight text-gray-900">Settings</h1>

      <Card>
        <div className="p-6 border-b border-gray-100">
          <h2 className="text-lg font-semibold">Business Information</h2>
          <p className="text-sm text-gray-500">This information will appear on your invoices.</p>
        </div>
        <div className="p-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            {success && (
              <div className="p-3 rounded-lg bg-emerald-50 text-emerald-600 text-sm">
                {success}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Business Name</label>
                <Input value={businessName} onChange={e => setBusinessName(e.target.value)} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Logo</label>
                <div className="flex items-center gap-4">
                  {businessLogo && (
                    <img src={businessLogo} alt="Logo" className="h-10 object-contain rounded border border-gray-200" />
                  )}
                  <div className="flex-1">
                    <Input 
                      type="file" 
                      accept="image/*" 
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onloadend = () => {
                            setBusinessLogo(reader.result as string);
                          };
                          reader.readAsDataURL(file);
                        }
                      }} 
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Address</label>
              <textarea 
                className="w-full rounded-lg border border-gray-200 p-3 text-sm focus:outline-none focus:ring-1 focus:ring-[#781213]"
                rows={3}
                value={address} onChange={e => setAddress(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Phone</label>
                <Input value={phone} onChange={e => setPhone(e.target.value)} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Email</label>
                <Input type="email" value={email} onChange={e => setEmail(e.target.value)} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Website</label>
                <Input value={website} onChange={e => setWebsite(e.target.value)} />
              </div>
            </div>

            <h3 className="text-lg font-semibold mt-8 mb-4">Invoice Settings</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Currency</label>
                <select 
                  value={currency} 
                  onChange={e => setCurrency(e.target.value)}
                  className="flex h-9 w-full rounded-lg border border-gray-200 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#781213]"
                >
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                  <option value="BDT">BDT (৳)</option>
                  <option value="INR">INR (₹)</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Invoice Prefix</label>
                <Input value={invoicePrefix} onChange={e => setInvoicePrefix(e.target.value)} placeholder="e.g. INV" />
              </div>
            </div>

            <div className="pt-4 flex justify-end">
              <Button type="submit" disabled={loading}>
                {loading ? 'Saving...' : 'Save Settings'}
              </Button>
            </div>
          </form>
        </div>
      </Card>
    </div>
  );
}
