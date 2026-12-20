import { useState, useEffect } from 'react';
import { FileText, Loader2, Heart, Activity, Calendar } from 'lucide-react';
import { getMyRecords } from '../../api/records';

export default function HealthRecords() {
  const [records, setRecords] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchRecords = async () => {
      try {
        const data = await getMyRecords();
        setRecords(data.records || []);
      } catch (error) { console.error(error); } finally { setIsLoading(false); }
    };
    fetchRecords();
  }, []);

  return (
    <div className="max-w-[1100px] mx-auto space-y-6">
      <div>
        <h1 className="text-xl md:text-2xl font-bold text-gray-900">Health records</h1>
        <p className="text-sm text-gray-500 mt-1">View your clinical history and vitals.</p>
      </div>

      {isLoading ? (
        <div className="p-12 flex justify-center">
          <Loader2 className="animate-spin text-[#00765d]" size={32} />
        </div>
      ) : records.length === 0 ? (
        <div className="bg-white p-12 text-center text-gray-500 rounded-2xl border border-gray-100 text-sm">
          No health records found yet.
        </div>
      ) : (
        <div className="space-y-4">
          {records.map((record) => (
            <div key={record._id} className="bg-white p-5 md:p-6 rounded-2xl shadow-sm border border-gray-100">
              <div className="flex justify-between items-start mb-4 border-b border-gray-100 pb-4">
                <div>
                  <h3 className="font-bold text-base text-gray-900">
                    Dr. {record.healthcareWorker?.user?.fullName || 'Doctor'}
                  </h3>
                  <p className="text-sm text-gray-500 mt-0.5">
                    {new Date(record.createdAt).toLocaleDateString('en-GB', {
                      day: 'numeric', month: 'long', year: 'numeric',
                    })}
                  </p>
                </div>
                <div className="w-9 h-9 rounded-full bg-[#E6F4F1] flex items-center justify-center">
                  <FileText className="text-[#00765d]" size={18} />
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                <div className="bg-[#E6F4F1] p-3 rounded-xl">
                  <p className="text-xs text-[#00765d] font-semibold mb-1 flex items-center gap-1">
                    <Activity size={12} /> Blood pressure
                  </p>
                  <p className="font-bold text-base text-gray-900">{record.bloodPressure || '—'}</p>
                </div>
                <div className="bg-[#E6F4F1] p-3 rounded-xl">
                  <p className="text-xs text-[#00765d] font-semibold mb-1">Weight</p>
                  <p className="font-bold text-base text-gray-900">
                    {record.weight ? `${record.weight} kg` : '—'}
                  </p>
                </div>
                <div className="bg-[#E6F4F1] p-3 rounded-xl">
                  <p className="text-xs text-[#00765d] font-semibold mb-1">Temperature</p>
                  <p className="font-bold text-base text-gray-900">
                    {record.temperature ? `${record.temperature} °C` : '—'}
                  </p>
                </div>
                <div className="bg-[#E6F4F1] p-3 rounded-xl">
                  <p className="text-xs text-[#00765d] font-semibold mb-1 flex items-center gap-1">
                    <Heart size={12} /> Fetal HR
                  </p>
                  <p className="font-bold text-base text-gray-900">
                    {record.fetalHeartRate ? `${record.fetalHeartRate} bpm` : '—'}
                  </p>
                </div>
              </div>

              <div className="mb-2">
                <p className="text-sm font-semibold text-gray-800">Notes</p>
                <p className="text-sm text-gray-600 mt-1">{record.clinicalNotes || 'No notes provided.'}</p>
              </div>

              {record.nextVisitDate && (
                <div className="bg-[#FFF7F0] p-3 rounded-xl flex items-center gap-2 mt-4 w-fit border border-orange-100">
                  <Calendar size={14} className="text-[#00765d]" />
                  <p className="text-sm font-medium text-gray-800">
                    Next visit: {new Date(record.nextVisitDate).toLocaleDateString('en-GB', {
                      day: 'numeric', month: 'short', year: 'numeric',
                    })}
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}