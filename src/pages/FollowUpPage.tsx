import { useState, useEffect } from 'react';
import { Search, Filter, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { getWorkerFollowUps, updateFollowUp } from '../api/appointments';

type FollowUpStatus = 'PENDING' | 'COMPLETED' | 'CANCELLED';

export default function FollowUpPage() {
  const [followUps, setFollowUps] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | FollowUpStatus>('ALL');
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  useEffect(() => {
    fetchFollowUps();
  }, []);

  const fetchFollowUps = async () => {
    setIsLoading(true);
    try {
      const data = await getWorkerFollowUps();
      setFollowUps(data.followUps || []);
    } catch (error) {
      console.error('Failed to fetch follow-ups', error);
      toast.error('Failed to load follow-ups');
    } finally {
      setIsLoading(false);
    }
  };

  const handleStatusChange = async (id: string, status: FollowUpStatus) => {
    try {
      await updateFollowUp(id, { status });
      setFollowUps((prev) => prev.map((f) => (f._id === id ? { ...f, status } : f)));
      toast.success(`Follow-up marked as ${status.toLowerCase()}`);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to update follow-up');
    }
  };

  // Stats
  const total = followUps.length;
  const pending = followUps.filter((f) => f.status === 'PENDING').length;
  const completed = followUps.filter((f) => f.status === 'COMPLETED').length;
  const cancelled = followUps.filter((f) => f.status === 'CANCELLED').length;

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'PENDING':
        return <span className="text-orange-500 font-medium text-xs">Pending</span>;
      case 'COMPLETED':
        return <span className="text-green-500 font-medium text-xs">Completed</span>;
      case 'CANCELLED':
        return <span className="text-gray-500 font-medium text-xs">Cancelled</span>;
      default:
        return <span className="text-gray-500 font-medium text-xs">{status}</span>;
    }
  };

  const filteredFollowUps = followUps.filter((f) => {
    const matchesSearch = (f.mother?.fullName || '')
      .toLowerCase()
      .includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || f.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="max-w-[1500px] mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-800">Follow-up Management</h1>
        <p className="text-sm text-gray-500 mt-1">
          Track and manage follow-up activities for expecting and nursing mothers.
        </p>
      </div>

      {/* Summary Pills */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="bg-[#00765d] text-white px-4 py-2 rounded-full text-sm font-medium shadow-sm flex items-center gap-2">
          Total Follow up <span className="bg-white/20 px-2 py-0.5 rounded-md text-xs">{total}</span>
        </div>
        <div className="bg-yellow-400 text-white px-4 py-2 rounded-full text-sm font-medium shadow-sm flex items-center gap-2">
          Pending <span className="bg-white/20 px-2 py-0.5 rounded-md text-xs">{pending}</span>
        </div>
        <div className="bg-green-500 text-white px-4 py-2 rounded-full text-sm font-medium shadow-sm flex items-center gap-2">
          Completed <span className="bg-white/20 px-2 py-0.5 rounded-md text-xs">{completed}</span>
        </div>
        <div className="bg-gray-500 text-white px-4 py-2 rounded-full text-sm font-medium shadow-sm flex items-center gap-2">
          Cancelled <span className="bg-white/20 px-2 py-0.5 rounded-md text-xs">{cancelled}</span>
        </div>
      </div>

      {/* Search + Filter */}
      <div className="flex justify-end items-center gap-4">
        <div className="relative w-full max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input
            type="text"
            placeholder="Search mother..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-mamacare-dark bg-white"
          />
        </div>

        <div className="relative">
          <button
            onClick={() => setIsFilterOpen(!isFilterOpen)}
            className="flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors shadow-sm"
          >
            Filters <Filter size={16} />
          </button>

          {isFilterOpen && (
            <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-lg border border-gray-100 z-10 p-2">
              <p className="text-xs font-semibold text-gray-400 px-2 py-1 uppercase tracking-wider">
                Status
              </p>
              {(['ALL', 'PENDING', 'COMPLETED', 'CANCELLED'] as const).map((status) => (
                <button
                  key={status}
                  onClick={() => {
                    setStatusFilter(status);
                    setIsFilterOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2 rounded-md text-sm ${
                    statusFilter === status
                      ? 'bg-mamacare-dark text-white'
                      : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  {status === 'ALL' ? 'All Statuses' : status}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 bg-[#F4F7F6]">
          <h2 className="font-bold text-gray-800">Follow-up Records</h2>
        </div>

        {isLoading ? (
          <div className="p-12 flex justify-center text-mamacare-dark">
            <Loader2 className="animate-spin" size={32} />
          </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="text-gray-500 text-sm border-b border-gray-100">
                <th className="px-6 py-4 font-medium">Mother</th>
                <th className="px-6 py-4 font-medium">Follow-up Type</th>
                <th className="px-6 py-4 font-medium">Reason</th>
                <th className="px-6 py-4 font-medium">Date</th>
                <th className="px-6 py-4 font-medium">Assigned Provider</th>
                <th className="px-6 py-4 font-medium">Status</th>
                <th className="px-6 py-4 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filteredFollowUps.map((item) => (
                <tr key={item._id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="px-6 py-4 font-medium text-gray-800 text-sm">
                    {item.mother?.fullName || 'Unknown'}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">Appointment</td>
                  <td className="px-6 py-4 text-sm text-gray-500">{item.reason}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    {new Date(item.dueAt).toLocaleDateString('en-GB', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    {item.healthcareWorker?.user?.fullName || 'You'}
                  </td>
                  <td className="px-6 py-4">{getStatusLabel(item.status)}</td>
                  <td className="px-6 py-4 text-right">
                    {item.status === 'PENDING' ? (
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => handleStatusChange(item._id, 'COMPLETED')}
                          className="text-xs font-semibold bg-green-50 text-green-700 px-2.5 py-1.5 rounded-lg hover:bg-green-100"
                        >
                          Complete
                        </button>
                        <button
                          onClick={() => handleStatusChange(item._id, 'CANCELLED')}
                          className="text-xs font-semibold bg-gray-100 text-gray-700 px-2.5 py-1.5 rounded-lg hover:bg-gray-200"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs text-gray-400">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {!isLoading && filteredFollowUps.length === 0 && (
          <div className="p-12 text-center text-gray-400 text-sm">
            No follow-up records found.
          </div>
        )}
      </div>
    </div>
  );
}