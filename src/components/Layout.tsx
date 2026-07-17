import { useState, useRef, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Users, FolderKanban, FileText, BarChart3, Settings as SettingsIcon, LogOut, Menu, Search, X } from 'lucide-react';
import { auth } from '../lib/firebase';
import { signOut } from 'firebase/auth';
import { useDataStore } from '../store/dataStore';
import { useAuthStore } from '../store/authStore';

export default function Layout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  const { clients, projects, invoices } = useDataStore();
  const { profile } = useAuthStore();

  const handleLogout = async () => {
    await signOut(auth);
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setIsSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const searchResults = () => {
    if (!searchQuery) return { clients: [], projects: [], invoices: [] };
    const q = searchQuery.toLowerCase();
    return {
      clients: clients.filter(c => c.name.toLowerCase().includes(q) || c.company.toLowerCase().includes(q)).slice(0, 3),
      projects: projects.filter(p => p.projectName.toLowerCase().includes(q)).slice(0, 3),
      invoices: invoices.filter(i => i.invoiceNumber.toLowerCase().includes(q)).slice(0, 3)
    };
  };

  const results = searchResults();
  const hasResults = results.clients.length > 0 || results.projects.length > 0 || results.invoices.length > 0;

  const handleNavigate = (path: string) => {
    navigate(path);
    setSearchQuery('');
    setIsSearchFocused(false);
  };

  const navItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'Clients', path: '/clients', icon: Users },
    { name: 'Projects', path: '/projects', icon: FolderKanban },
    { name: 'Invoices', path: '/invoices', icon: FileText },
    { name: 'Reports', path: '/reports', icon: BarChart3 },
    { name: 'Settings', path: '/settings', icon: SettingsIcon },
  ];

  return (
    <div className="min-h-screen bg-[#F8F8F8] flex print:bg-white">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 z-20 bg-black/50 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed inset-y-0 left-0 z-30 w-64 bg-white border-r border-gray-200 transform transition-transform duration-200 ease-in-out md:relative md:translate-x-0 print:hidden
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="h-16 flex items-center px-6 border-b border-gray-100">
          <div className="flex items-center gap-2 text-[#781213] font-bold text-lg">
            {profile?.businessLogo ? (
              <img src={profile.businessLogo} alt="Logo" className="h-8 object-contain" />
            ) : (
              <div className="w-8 h-8 rounded-lg bg-[#781213] text-white flex items-center justify-center">
                {profile?.businessName?.charAt(0) || 'CB'}
              </div>
            )}
            {profile?.businessName || 'Creative Biz'}
          </div>
        </div>

        <nav className="p-4 space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.name}
              to={item.path}
              className={({ isActive }) => `
                flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors
                ${isActive 
                  ? 'bg-[#781213]/10 text-[#781213]' 
                  : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'}
              `}
              onClick={() => setSidebarOpen(false)}
            >
              <item.icon className="w-4 h-4" />
              {item.name}
            </NavLink>
          ))}
        </nav>

        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-100">
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 px-3 py-2 w-full rounded-lg text-sm font-medium text-gray-600 hover:bg-red-50 hover:text-red-600 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 print:bg-white">
        {/* Top Header */}
        <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-4 sm:px-6 z-10 sticky top-0 print:hidden">
          <button 
            className="md:hidden p-2 -ml-2 text-gray-600 hover:bg-gray-100 rounded-lg"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="flex-1 flex items-center max-w-md ml-4 md:ml-0 relative" ref={searchRef}>
            <div className="relative w-full">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input 
                type="text" 
                placeholder="Search clients, projects, invoices..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setIsSearchFocused(true)}
                className="w-full h-9 pl-9 pr-8 rounded-full bg-gray-100 border-transparent focus:bg-white focus:border-[#781213] focus:ring-1 focus:ring-[#781213] text-sm transition-all"
              />
              {searchQuery && (
                <button 
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Dropdown */}
            {isSearchFocused && searchQuery && (
              <div className="absolute top-full mt-2 left-0 right-0 bg-white border border-gray-100 rounded-xl shadow-lg py-2 z-50">
                {!hasResults ? (
                  <div className="px-4 py-3 text-sm text-gray-500">No results found for "{searchQuery}"</div>
                ) : (
                  <div className="max-h-[60vh] overflow-y-auto">
                    {results.clients.length > 0 && (
                      <div className="px-2">
                        <div className="px-2 py-1 text-xs font-semibold text-gray-400 uppercase tracking-wider">Clients</div>
                        {results.clients.map(client => (
                          <div 
                            key={client.id} 
                            onClick={() => handleNavigate(`/clients/${client.id}`)}
                            className="px-2 py-2 text-sm text-gray-900 hover:bg-gray-50 rounded-lg cursor-pointer flex items-center gap-2"
                          >
                            <Users className="w-4 h-4 text-gray-400" />
                            {client.name} {client.company ? `(${client.company})` : ''}
                          </div>
                        ))}
                      </div>
                    )}
                    
                    {results.projects.length > 0 && (
                      <div className="px-2 mt-2">
                        <div className="px-2 py-1 text-xs font-semibold text-gray-400 uppercase tracking-wider">Projects</div>
                        {results.projects.map(project => (
                          <div 
                            key={project.id} 
                            onClick={() => handleNavigate('/projects')}
                            className="px-2 py-2 text-sm text-gray-900 hover:bg-gray-50 rounded-lg cursor-pointer flex items-center gap-2"
                          >
                            <FolderKanban className="w-4 h-4 text-gray-400" />
                            {project.projectName}
                          </div>
                        ))}
                      </div>
                    )}

                    {results.invoices.length > 0 && (
                      <div className="px-2 mt-2">
                        <div className="px-2 py-1 text-xs font-semibold text-gray-400 uppercase tracking-wider">Invoices</div>
                        {results.invoices.map(invoice => (
                          <div 
                            key={invoice.id} 
                            onClick={() => handleNavigate(`/invoices/${invoice.id}`)}
                            className="px-2 py-2 text-sm text-gray-900 hover:bg-gray-50 rounded-lg cursor-pointer flex items-center gap-2"
                          >
                            <FileText className="w-4 h-4 text-gray-400" />
                            {invoice.invoiceNumber}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
          
          <div className="ml-4 flex items-center gap-4">
            <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-sm font-medium text-gray-600">
              {profile?.businessName?.charAt(0) || 'U'}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <div className="flex-1 p-4 sm:p-6 lg:p-8 overflow-auto print:p-0 print:overflow-visible">
          {children}
        </div>
      </main>
    </div>
  );
}
