import { useState, useEffect, useMemo } from 'react';
import { Search, Filter, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getWorkerAppointments } from '../api/appointments';

const STATUS_FILTERS = ['ALL', 'ATTENDED', 'MISSED', 'CANCELLED'] as const;

export default function AttendancePage() {
  const navigate = useNavigate();
  const [records, setRecords] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<(typeof STATUS_FILTERS)[number]>('ALL');
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  useEffect(() => { fetchAttendance(); }, []);

  const fetchAttendance = async () => {
    setIsLoading(true);
    try {
      const data = await getWorkerAppointments();
      const pastAppointments = (data.appointments || []).filter((apt: any) => {
        const isPast = new Date(apt.scheduledAt) < new Date();
        const isFinalStatus = ['ATTENDED', 'MISSED', 'CANCELLED'].includes(apt.status);
        return isPast || isFinalStatus;
      });
      setRecords(pastAppointments);
    } catch (error) {
      console.error('Failed to fetch attendance', error);
    } finally {
      setIsLoading(false);
    }
  };

  const stats = useMemo(
    () => ({
      total: records.length,
      attended: records.filter((r) => r.status === 'ATTENDED').length,
      missed: records.filter((r) => r.status === 'MISSED').length,
      cancelled: records.filter((r) => r.status === 'CANCELLED').length,
    }),
    [records]
  );

  const missedRecords = useMemo(
    () => records.filter((r) => r.status === 'MISSED'),
    [records]
  );

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'ATTENDED':
        return <span className="text-blue-600 font-medium text-xs md:text-sm whitespace-nowrap">Attended</span>;
      case 'MISSED':
        return <span className="text-red-600 font-medium text-xs md:text-sm whitespace-nowrap">Missed</span>;
      case 'CANCELLED':
        return <span className="text-gray-500 font-medium text-xs md:text-sm whitespace-nowrap">Cancelled</span>;
      default:
        return <span className="text-gray-500 font-medium text-xs md:text-sm">{status}</span>;
    }
  };

  const filteredRecords = records.filter((r) => {
    const matchesSearch = (r.mother?.fullName || '')
      .toLowerCase()
      .includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || r.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="max-w-[1500px] mx-auto space-y-6">
      <div>
        <h1 className="text-xl md:text-2xl font-bold text-gray-800">Attendance Management</h1>
        <p className="text-sm text-gray-500 mt-1">
          Track appointment attendance and identify mothers who require follow-up
        </p>
      </div>

      <div className="flex gap-3 overflow-x-auto pb-2 -mx-4 px-4 md:mx-0 md:px-0 md:flex-wrap">
        <div className="bg-[#00765d] text-white px-3 md:px-4 py-2 rounded-full text-xs md:text-sm font-medium shadow-sm flex items-center gap-2 whitespace-nowrap">
          Total <span className="bg-white/20 px-2 py-0.5 rounded-md text-xs">{stats.total}</span>
        </div>
        <div className="bg-blue-500 text-white px-3 md:px-4 py-2 rounded-full text-xs md:text-sm font-medium shadow-sm flex items-center gap-2 whitespace-nowrap">
          Attended <span className="bg-white/20 px-2 py-0.5 rounded-md text-xs">{stats.attended}</span>
        </div>
        <div className="bg-red-500 text-white px-3 md:px-4 py-2 rounded-full text-xs md:text-sm font-medium shadow-sm flex items-center gap-2 whitespace-nowrap">
          Missed <span className="bg-white/20 px-2 py-0.5 rounded-md text-xs">{stats.missed}</span>
        </div>
        <div className="bg-gray-500 text-white px-3 md:px-4 py-2 rounded-full text-xs md:text-sm font-medium shadow-sm flex items-center gap-2 whitespace-nowrap">
          Cancelled <span className="bg-white/20 px-2 py-0.5 rounded-md text-xs">{stats.cancelled}</span>
        </div>
      </div>

      <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-3 md:gap-4">
        <div className="relative w-full md:max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input
            type="text"
            placeholder="Search patient name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-mamacare-dark bg-white"
          />
        </div>

        <div className="relative self-end md:self-auto">
          <button
            onClick={() => setIsFilterOpen(!isFilterOpen)}
            className="flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors shadow-sm"
          >
            Filters <Filter size={16} />
          </button>

          {isFilterOpen && (
            <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-lg border border-gray-100 z-10 p-2">
              <p className="text-xs font-semibold text-gray-400 px-2 py-1 uppercase tracking-wider">Status</p>
              {STATUS_FILTERS.map((status) => (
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

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="px-4 md:px-6 py-4 border-b border-gray-100 bg-[#F4F7F6]">
          <h2 className="font-bold text-gray-800">Appointment Attendance Records</h2>
        </div>

        {isLoading ? (
          <div className="p-12 flex justify-center text-mamacare-dark">
            <Loader2 className="animate-spin" size={32} />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left border-collapse">
              <thead>
                <tr className="text-gray-500 text-sm border-b border-gray-100">
                  <th className="px-4 md:px-6 py-4 font-medium">Mother</th>
                  <th className="px-4 md:px-6 py-4 font-medium">ID</th>
                  <th className="px-4 md:px-6 py-4 font-medium">Type</th>
                  <th className="px-4 md:px-6 py-4 font-medium">Date</th>
                  <th className="px-4 md:px-6 py-4 font-medium text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filteredRecords.map((record) => (
                  <tr key={record._id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-4 md:px-6 py-4 font-medium text-gray-800 text-sm">
                      {record.mother?.fullName || 'Unknown'}
                    </td>
                    <td className="px-4 md:px-6 py-4 text-sm text-gray-500 font-mono">
                      MC-{record._id.substring(0, 4).toUpperCase()}
                    </td>
                    <td className="px-4 md:px-6 py-4 text-sm text-gray-600">
                      {record.reason || 'Antenatal'}
                    </td>
                    <td className="px-4 md:px-6 py-4 text-sm text-gray-600 whitespace-nowrap">
                      {new Date(record.scheduledAt).toLocaleDateString('en-GB', {
                        day: '2-digit', month: 'short', year: 'numeric',
                      })}
                    </td>
                    <td className="px-4 md:px-6 py-4 text-sm text-right">
                      {getStatusLabel(record.status)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!isLoading && filteredRecords.length === 0 && (
          <div className="p-12 text-center text-gray-400 text-sm">No records found.</div>
        )}
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="px-4 md:px-6 py-4 border-b border-gray-100 bg-[#F4F7F6]">
          <h2 className="font-bold text-gray-800">Missed Appointments</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-left border-collapse">
            <thead>
              <tr className="text-gray-500 text-sm border-b border-gray-100">
                <th className="px-4 md:px-6 py-4 font-medium">Mother</th>
                <th className="px-4 md:px-6 py-4 font-medium">Date</th>
                <th className="px-4 md:px-6 py-4 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {missedRecords.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-4 md:px-6 py-8 text-center text-gray-400 text-sm">
                    No missed appointments
                  </td>
                </tr>
              ) : (
                missedRecords.map((record) => (
                  <tr key={record._id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-4 md:px-6 py-4 font-medium text-gray-800 text-sm">
                      {record.mother?.fullName || 'Unknown'}
                    </td>
                    <td className="px-4 md:px-6 py-4 text-sm text-gray-600 whitespace-nowrap">
                      {new Date(record.scheduledAt).toLocaleDateString('en-GB', {
                        day: '2-digit', month: 'short', year: 'numeric',
                      })}
                    </td>
                    <td className="px-4 md:px-6 py-4 text-sm text-right whitespace-nowrap">
                      <button
                        onClick={() => navigate('/doctor/appointments')}
                        className="text-mamacare-dark hover:underline font-medium"
                      >
                        Create Follow-up
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex justify-center pt-4">
        <button
          onClick={() => navigate('/doctor/follow-up')}
          className="bg-[#00765d] text-white px-6 md:px-8 py-3 rounded-lg font-semibold shadow-md hover:bg-[#005f4a] transition-colors"
        >
          View Follow-up
        </button>
      </div>
    </div>
  );
}